import { existsSync } from 'node:fs'
import type { WebContents } from 'electron'
import { open, readdir, readFile, stat } from 'node:fs/promises'
import path from 'node:path'
import { galleryKey, listGallery } from '../../core/media/gallery'
import type { DirEntry } from '../../core/media/gallery'
import { IMAGE_HEAD_BYTES, imageSize } from '../../core/media/imageSize'
import type { ImageSize } from '../../core/media/imageSize'
import { itemAt, walkItems } from '../../core/page/items'
import { loadConsoleRules, loadProject, PROJECT_FILE } from '../../core/config/load'
import type { ReadFile } from '../../core/config/load'
import type { Diagnostic, MarkdownFile, Project, ProjectView } from '../../core/config/types'
import type { GalleryListing, GallerySection, ImageFile } from '../../core/media/types'
import type { Item, Page } from '../../core/page/types'
import { expandVariables } from '../../core/config/expand'
import { isUrl } from '../../core/embed/links'
import { resolveConfigPath, variableContext } from '../../core/config/variables'
import { t } from '../../core/i18n'

const readFileIfExists: ReadFile = async (p) => {
  try {
    return await readFile(p, 'utf8')
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === 'ENOENT') return undefined
    throw e
  }
}

/**
 * 起動引数から案件フォルダを決める。`.launcher` ファイルか、それを含むフォルダを受け付ける。
 * 相対パスは cwd（既定はこのプロセスの作業フォルダ）から見る
 */
export function launcherDirFromArgs(args: string[], cwd = process.cwd()): string | undefined {
  for (const arg of args) {
    if (arg.startsWith('-')) continue
    const abs = path.resolve(cwd, arg)
    if (abs.endsWith('.launcher')) return path.dirname(abs)
    if (existsSync(path.join(abs, PROJECT_FILE))) return abs
  }
  return undefined
}

/** Windows のポータブル版か（一時フォルダに展開して動き、元の exe の置き場所が環境変数で渡る） */
export function isPortable(env: NodeJS.ProcessEnv): boolean {
  return !!env['PORTABLE_EXECUTABLE_DIR']
}

/**
 * アプリと同じフォルダに `work.launcher` があれば、そのフォルダを案件にする。
 * ポータブル版は一時フォルダに展開して動くため、元の exe の置き場所（PORTABLE_EXECUTABLE_DIR）を先に見る
 */
export function launcherDirNextToApp(execPath: string, env: NodeJS.ProcessEnv): string | undefined {
  const dirs = [env['PORTABLE_EXECUTABLE_DIR'], path.dirname(execPath)]
  return dirs.find((d): d is string => !!d && existsSync(path.join(d, PROJECT_FILE)))
}

/** IPC を送ってきたウィンドウで開いている案件を返す */
export type ViewOf = (sender: WebContents) => ProjectView | undefined

export interface LoadedProject {
  view: ProjectView
  /** 読もうとしたファイル（無かったものも含む）。変更の見張りに使う */
  files: string[]
}

export async function loadProjectView(launcherDir: string | undefined): Promise<LoadedProject> {
  const platform = process.platform
  // 案件が決まらなければ、画面は開始画面を出す
  if (!launcherDir) {
    return {
      view: {
        platform,
        css: [],
        consoleRules: [],
        mdfiles: {},
        images: {},
        galleries: {},
        diagnostics: []
      },
      files: []
    }
  }
  const files = new Set<string>()
  const read: ReadFile = (p) => {
    files.add(p)
    return readFileIfExists(p)
  }
  const { project, diagnostics } = await loadProject(launcherDir, read)
  const css = project ? await readStyles(project, launcherDir, read, diagnostics) : []
  const consoleRules = await loadConsoleRules(launcherDir, read)
  diagnostics.push(...consoleRules.diagnostics)
  const mdfiles = project ? await readMdfiles(project, launcherDir, read, diagnostics) : {}
  const images = project ? await readImages(project, launcherDir, files) : {}
  const galleries = project ? await readGalleries(project, launcherDir, files, diagnostics) : {}
  return {
    view: {
      launcherDir,
      workDir: project && variableContext(project, launcherDir, process.env).workDir,
      platform,
      project,
      css,
      consoleRules: consoleRules.rules,
      mdfiles,
      images,
      galleries,
      diagnostics
    },
    files: [...files]
  }
}

/** launcherDir からの相対パス（`/` 区切り）。案件フォルダの外なら undefined */
function relativePath(abs: string, launcherDir: string): string | undefined {
  const rel = path.relative(launcherDir, abs)
  if (!rel || rel.startsWith('..') || path.isAbsolute(rel)) return undefined
  return rel.split(path.sep).join('/')
}

async function readMdfiles(
  project: Project,
  launcherDir: string,
  read: ReadFile,
  diagnostics: Diagnostic[]
): Promise<ProjectView['mdfiles']> {
  const mdfiles: ProjectView['mdfiles'] = {}
  for (const page of project.pages) {
    const files: Record<string, MarkdownFile> = (mdfiles[page.id] = {})
    for (const item of walkItems(page.items)) {
      if (item.kind !== 'mdfile' || item.path in files) continue
      const ctx = variableContext(project, launcherDir, process.env, page, item)
      const { value } = expandVariables(item.path, ctx)
      const abs = resolveConfigPath(value, launcherDir)
      const text = await read(abs)
      if (text === undefined) {
        diagnostics.push({
          level: 'warning',
          file: t().load.page(page.id),
          message: t().load.mdMissing(item.path)
        })
      }
      files[item.path] = { path: relativePath(abs, launcherDir), text }
    }
  }
  return mdfiles
}

/**
 * image 項目のファイルの場所を決める。相対パスは launcherDir 起点で、フォルダの外も指せる（書いた人が指したファイルのため）。
 * ファイルは watched に足し、変わったら読み直す
 */
async function readImages(
  project: Project,
  launcherDir: string,
  watched: Set<string>
): Promise<ProjectView['images']> {
  const images: ProjectView['images'] = {}
  let nextId = 0
  for (const page of project.pages) {
    const files: Record<string, ImageFile> = (images[page.id] = {})
    for (const item of walkItems(page.items)) {
      if (item.kind !== 'image' || item.path in files || isUrl(item.path)) continue
      const ctx = variableContext(project, launcherDir, process.env, page, item)
      const file = resolveConfigPath(expandVariables(item.path, ctx).value, launcherDir)
      watched.add(file)
      const mtime = await stat(file).then(
        (s) => (s.isFile() ? s.mtimeMs : 0),
        () => 0
      )
      files[item.path] = { id: nextId++, file, mtime }
    }
  }
  return images
}

/** フォルダの中身。無い・フォルダでない・読めないときは undefined */
async function listDir(abs: string): Promise<DirEntry[] | undefined> {
  try {
    const entries = await readdir(abs, { withFileTypes: true })
    return await Promise.all(
      entries.map(async (e) => {
        const full = path.join(abs, e.name)
        // シンボリックリンクは先を見て、フォルダかファイルかを決める
        const st = await stat(full).catch(() => undefined)
        const dir = st?.isDirectory() ?? false
        return { name: e.name, dir, mtime: st?.mtimeMs ?? 0, ...(st && !dir && { bytes: st.size }) }
      })
    )
  } catch {
    return undefined
  }
}

/** 読んだ画像の大きさ（絶対パス → 更新日時と大きさ）。読み直しのたびに読まないよう、アプリの間は持つ */
const sizeCache = new Map<string, { mtime: number; size?: ImageSize }>()

async function readImageSize(abs: string, mtime: number): Promise<ImageSize | undefined> {
  const cached = sizeCache.get(abs)
  if (cached?.mtime === mtime) return cached.size
  let size: ImageSize | undefined
  try {
    const file = await open(abs, 'r')
    try {
      const buf = new Uint8Array(IMAGE_HEAD_BYTES)
      const { bytesRead } = await file.read(buf, 0, buf.length, 0)
      size = imageSize(buf.subarray(0, bytesRead), abs)
    } finally {
      await file.close()
    }
  } catch {
    size = undefined
  }
  sizeCache.set(abs, { mtime, size })
  return size
}

/** 画像に幅と高さを付ける（justified のタイルの比率に使う） */
async function addImageSizes(dir: string, sections: GallerySection[]): Promise<void> {
  for (const section of sections) {
    for (const file of section.files) {
      if (file.media !== 'image') continue
      const size = await readImageSize(path.join(dir, ...file.path.split('/')), file.mtime)
      if (size) Object.assign(file, size)
    }
  }
}

/**
 * gallery・sounds 項目のフォルダを読む。見たフォルダは watched に足す（無いフォルダも、できたときに気づけるよう足す）。
 * 相対パスは open と同じく workDir 起点
 */
async function readGalleries(
  project: Project,
  launcherDir: string,
  watched: Set<string>,
  diagnostics: Diagnostic[]
): Promise<Record<string, GalleryListing>> {
  const galleries: Record<string, GalleryListing> = {}
  const visit = async (page: Page, items: Item[], parent: number[]): Promise<void> => {
    for (const [i, item] of items.entries()) {
      const at = [...parent, i]
      if ('items' in item) await visit(page, item.items, at)
      if (item.kind !== 'gallery' && item.kind !== 'sounds') continue
      const ctx = variableContext(project, launcherDir, process.env, page, item)
      const dir = resolveConfigPath(expandVariables(item.path, ctx).value, ctx.workDir!)
      // sounds はサブフォルダをツリーで見せるため、いつも全部読む
      const options = item.kind === 'gallery' ? item : { ...item, subfolders: true, audio: true }
      const result = await listGallery(options, (rel) => listDir(path.join(dir, ...rel.split('/'))))
      for (const rel of result.dirs) watched.add(path.join(dir, ...rel.split('/')))
      const missing = !('sections' in result)
      if (!missing && item.kind === 'gallery' && item.layout === 'justified') {
        await addImageSizes(dir, result.sections)
      }
      if (missing) {
        diagnostics.push({
          level: 'warning',
          file: t().load.page(page.id),
          message: t().load.galleryMissing(item.path)
        })
      }
      galleries[galleryKey(page.id, at)] = {
        id: Object.keys(galleries).length,
        dir,
        sections: missing ? [] : result.sections,
        truncated: missing ? false : result.truncated,
        missing
      }
    }
  }
  for (const page of project.pages) await visit(page, page.items, [])
  return galleries
}

async function readStyles(
  project: Project,
  launcherDir: string,
  read: ReadFile,
  diagnostics: Diagnostic[]
): Promise<string[]> {
  const css: string[] = []
  for (const style of project.styles) {
    const { value } = expandVariables(style, variableContext(project, launcherDir, process.env))
    const text = await read(resolveConfigPath(value, launcherDir))
    if (text === undefined) {
      diagnostics.push({ level: 'warning', file: style, message: t().load.styleMissing })
    } else {
      css.push(text)
    }
  }
  return css
}

/** 画面から受け取ったページ ID と位置の並びで、メインが読んだ設定の項目を探す */
export function findItem(
  view: ProjectView | undefined,
  pageId: string,
  path: number[]
): { project: Project; launcherDir: string; page: Page; item: Item } | undefined {
  const page = view?.project?.pages.find((p) => p.id === pageId)
  const item = page && Array.isArray(path) ? itemAt(page.items, path) : undefined
  if (!view?.project || !view.launcherDir || !page || !item) return undefined
  return { project: view.project, launcherDir: view.launcherDir, page, item }
}
