import path from 'node:path'
import { checkItemRefs } from '../../page/itemState'
import { mergeProject } from '../merge'
import { FORBIDDEN_SCHEMES, normalizeScheme } from '../../open/schemes'
import { EXEC_KINDS } from '../../run/types'
import type { Diagnostic, Project } from '../types'
import type { Page } from '../../page/types'
import type { ScmConfig, ScmOpen } from '../../git/types'
import { readInfo } from './info'
import { PAGE_ID, readItems } from './items'
import { FatalError, isObj, parseYaml, Reader } from './reader'
import type { ReadFile } from './reader'
import { t } from '../../i18n'

// 設定ファイルを読み、正規化する（仕様は docs/config.md）。
// 共通の読み方は reader.ts、項目は items.ts、info は info.ts、コンソールのルールは console.ts

export { CONSOLE_FILES, loadConsoleRules } from './console'
export type { ReadFile } from './reader'

/** 起動用のファイル。中身は読まず、案件フォルダの目印とダブルクリックの入口にだけ使う */
export const PROJECT_FILE = 'work.launcher'
export const CONFIG_FILE = 'launcher/config.yaml'
export const LOCAL_FILE = 'launcher/config.local.yaml'

/** config.yaml に scripts が無いときに読む JS（フォルダなら中の .js すべて） */
export const DEFAULT_SCRIPTS = ['launcher/scripts']

export interface LoadResult {
  /** 構文エラーなど、ページを出せないときは undefined */
  project?: Project
  diagnostics: Diagnostic[]
}

const TOP_KEYS = [
  'version',
  'title',
  'cwd',
  'style',
  'scripts',
  'openSchemes',
  'scm',
  'pages',
  'info'
]
const PAGE_KEYS = ['id', 'title', 'icon', 'cwd', 'items', 'replace']

/** platform はパスの警告（Windows のドライブの直下）にだけ使う */
export async function loadProject(
  launcherDir: string,
  readFile: ReadFile,
  platform: NodeJS.Platform = process.platform
): Promise<LoadResult> {
  const diagnostics: Diagnostic[] = []
  try {
    const baseText = await readFile(path.join(launcherDir, CONFIG_FILE))
    if (baseText === undefined) {
      return {
        diagnostics: [{ level: 'error', file: CONFIG_FILE, message: t().load.noFile }]
      }
    }
    const r = new Reader(launcherDir, readFile, diagnostics, platform)
    const base = await readProject(r, baseText, CONFIG_FILE, true)
    const localText = await readFile(path.join(launcherDir, LOCAL_FILE))
    const local =
      localText === undefined ? undefined : await readProject(r, localText, LOCAL_FILE, false)
    return { project: checkItemRefs(mergeProject(base, local)), diagnostics }
  } catch (e) {
    if (e instanceof FatalError) return { diagnostics: [...diagnostics, e.diagnostic] }
    throw e
  }
}

async function readProject(
  r: Reader,
  text: string,
  file: string,
  isBase: boolean
): Promise<Project> {
  const raw = parseYaml(text, file) ?? {}
  if (!isObj(raw)) throw r.fatal(file, t().load.topNotMap)
  if (raw.version !== undefined && raw.version !== 1) {
    throw r.fatal(file, t().load.badVersion(String(raw.version)))
  }
  if (isBase && raw.version === undefined) r.error(file, t().load.noVersion)
  r.warnUnknown(raw, TOP_KEYS, file, t().load.top)

  for (const key of ['cwd', 'style'] as const) {
    r.warnDriveRoot(typeof raw[key] === 'string' ? raw[key] : undefined, file, t().load.top, key)
  }
  if (Array.isArray(raw.scripts)) {
    for (const s of raw.scripts) {
      if (typeof s === 'string') r.warnDriveRoot(s, file, t().load.top, 'scripts')
    }
  }
  const pages: Page[] = []
  for (const entry of r.list(raw.pages, file, 'pages')) {
    const page = await readPageEntry(r, entry, file)
    if (page) pages.push(page)
  }
  return {
    title: r.text(raw, 'title', file),
    cwd: r.str(raw, 'cwd', file),
    styles: [r.str(raw, 'style', file)].filter((s) => s !== undefined),
    scripts:
      isBase && raw.scripts === undefined
        ? DEFAULT_SCRIPTS
        : r.strings(raw.scripts, file, 'scripts'),
    openSchemes: readOpenSchemes(r, raw.openSchemes, file),
    scm: readScm(r, raw.scm, file),
    pages,
    info: readInfo(r, raw.info, file)
  }
}

/** scm（root と、git だけの設定）。書いていない値は undefined のまま（ローカル設定で上書きするため） */
function readScm(r: Reader, v: unknown, file: string): ScmConfig {
  const scm: ScmConfig = { open: [], git: {} }
  if (v === undefined) return scm
  if (!isObj(v)) {
    r.error(file, t().load.notMap('scm'))
    return scm
  }
  r.warnUnknown(v, ['root', 'open', 'git'], file, 'scm')
  scm.root = r.str(v, 'root', file)
  r.warnDriveRoot(scm.root, file, 'scm', 'root')
  scm.open = r.list(v.open, file, 'scm.open').flatMap((x) => readScmOpen(r, x, file) ?? [])
  if (v.git === undefined) return scm
  if (!isObj(v.git)) {
    r.error(file, t().load.notMap('scm.git'))
    return scm
  }
  r.warnUnknown(v.git, ['fetch'], file, 'scm.git')
  const fetch = v.git.fetch
  if (typeof fetch === 'number' && fetch >= 0) scm.git.fetch = fetch
  else if (fetch !== undefined) r.error(file, t().load.badFetch)
  return scm
}

/** scm.open の1行（label・icon と、実行の項目と同じ sh・bat・powershell・python） */
function readScmOpen(r: Reader, v: unknown, file: string): ScmOpen | undefined {
  if (!isObj(v)) {
    r.error(file, t().load.notMap('scm.open'))
    return undefined
  }
  r.warnUnknown(v, ['label', 'icon', ...EXEC_KINDS], file, 'scm.open')
  const label = r.text(v, 'label', file)
  const icon = r.str(v, 'icon', file)
  const scripts: ScmOpen['scripts'] = {}
  for (const kind of EXEC_KINDS) {
    const script = r.str(v, kind, file)
    if (script !== undefined) scripts[kind] = script
  }
  if (label === undefined || Object.keys(scripts).length === 0) {
    r.error(file, t().load.scmOpenEntry)
    return undefined
  }
  return { label, icon, scripts }
}

/** openSchemes を正規化して読む。書いていなければ undefined（既定を使う） */
function readOpenSchemes(r: Reader, v: unknown, file: string): string[] | undefined {
  if (v === undefined) return undefined
  const schemes: string[] = []
  for (const x of r.list(v, file, 'openSchemes')) {
    const name = typeof x === 'string' ? normalizeScheme(x) : undefined
    if (name === undefined) r.error(file, t().load.badScheme(String(x)))
    else if (FORBIDDEN_SCHEMES.includes(name)) r.error(file, t().load.forbiddenScheme(name))
    else if (!schemes.includes(name)) schemes.push(name)
  }
  return schemes
}

async function readPageEntry(r: Reader, entry: unknown, file: string): Promise<Page | undefined> {
  if (isObj(entry) && 'include' in entry) {
    if (typeof entry.include !== 'string') {
      r.error(file, t().load.includeNotPath)
      return undefined
    }
    const included = entry.include
    r.warnDriveRoot(included, file, 'pages', 'include')
    const text = await r.readFile(path.resolve(r.launcherDir, included))
    if (text === undefined) {
      r.error(file, t().load.includeMissing(included))
      return undefined
    }
    return readPage(r, parseYaml(text, included), included)
  }
  return readPage(r, entry, file)
}

function readPage(r: Reader, raw: unknown, file: string): Page | undefined {
  if (!isObj(raw)) {
    r.error(file, t().load.pageNotMap)
    return undefined
  }
  if (typeof raw.id !== 'string' || !PAGE_ID.test(raw.id)) {
    r.error(file, t().load.badPageId(String(raw.id)))
    return undefined
  }
  r.warnUnknown(raw, PAGE_KEYS, file, t().load.page(String(raw.id)))
  const page: Page = {
    id: raw.id,
    title: r.text(raw, 'title', file),
    icon: r.str(raw, 'icon', file),
    cwd: r.str(raw, 'cwd', file),
    items: readItems(r, raw.items, file, t().load.pageItems(String(raw.id)))
  }
  r.warnDriveRoot(page.cwd, file, t().load.page(page.id), 'cwd')
  if (raw.replace === true) page.replace = true
  return page
}
