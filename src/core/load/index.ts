import path from 'node:path'
import { checkItemRefs } from '../itemState'
import { mergeProject } from '../merge'
import { FORBIDDEN_SCHEMES, normalizeScheme } from '../schemes'
import type { Diagnostic, Page, Project } from '../types'
import { applyVars } from '../vars'
import { readInfo } from './info'
import { PAGE_ID, readItems } from './items'
import { FatalError, isObj, parseYaml, Reader } from './reader'
import type { ReadFile } from './reader'
import { t } from '../i18n'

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
  'vars',
  'pages',
  'info'
]
const PAGE_KEYS = ['id', 'title', 'icon', 'cwd', 'items', 'replace']

export async function loadProject(launcherDir: string, readFile: ReadFile): Promise<LoadResult> {
  const diagnostics: Diagnostic[] = []
  try {
    const baseText = await readFile(path.join(launcherDir, CONFIG_FILE))
    if (baseText === undefined) {
      return {
        diagnostics: [{ level: 'error', file: CONFIG_FILE, message: t().load.noFile }]
      }
    }
    const r = new Reader(launcherDir, readFile, diagnostics)
    const base = await readProject(r, baseText, CONFIG_FILE, true)
    const localText = await readFile(path.join(launcherDir, LOCAL_FILE))
    const local =
      localText === undefined ? undefined : await readProject(r, localText, LOCAL_FILE, false)
    const merged = applyVars(mergeProject(base, local), diagnostics, CONFIG_FILE)
    return { project: checkItemRefs(merged), diagnostics }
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
    vars: readVars(r, raw.vars, file),
    pages,
    info: readInfo(r, raw.info, file)
  }
}

/** vars。名前（英数字と `-` `_`）→ 文字列か数値 */
function readVars(r: Reader, v: unknown, file: string): Record<string, string> {
  if (v === undefined) return {}
  if (!isObj(v)) {
    r.error(file, t().load.varsNotMap)
    return {}
  }
  const vars: Record<string, string> = {}
  for (const [name, x] of Object.entries(v)) {
    const value = typeof x === 'string' || typeof x === 'number' ? String(x) : undefined
    if (!PAGE_ID.test(name)) r.error(file, t().load.badVarName(name))
    else if (value === undefined) r.error(file, t().load.varNotString(name))
    else vars[name] = value
  }
  return vars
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
  if (raw.replace === true) page.replace = true
  return page
}
