// 画面とメインの両方から使うため、node: モジュールに依存させない
import { folderName } from '../shared/paths'
import { assertNever } from '../shared/assertNever'
import { isButton } from './types'
import type { ExecKind } from '../run/types'
import type { Item, SliderRange } from './types'
import type { Project } from '../config/types'
import { t } from '../i18n'

/** この OS で実行する種類。実行できなければ undefined */
export function execKindFor(
  scripts: Partial<Record<ExecKind, string>>,
  platform: string
): ExecKind | undefined {
  // bat は Windows だけ。sh は Windows でも Git Bash で動かす
  if (platform === 'win32' && scripts.bat !== undefined) return 'bat'
  if (scripts.sh !== undefined) return 'sh'
  if (scripts.powershell !== undefined) return 'powershell'
  if (scripts.python !== undefined) return 'python'
  return undefined
}

/** md の値がファイルのパスか。1行だけで .md で終わればファイル、それ以外は本文 */
export function isMdFilePath(value: string): boolean {
  const v = value.trim()
  return !v.includes('\n') && /\.md$/i.test(v)
}

/** label が無いときの表示名。種類キーの値から作る（実行系はこの OS で実行する方の本文） */
export function itemLabel(item: Item, platform: string): string {
  if (item.kind === 'error') return t().run.errorLabel
  if (item.kind === 'break') return ''
  if (item.kind === 'heading') return item.text
  if (item.kind === 'alert') return item.text.split('\n')[0]
  if (item.kind === 'image') return item.label ?? folderName(item.path)
  if (item.kind === 'gallery' || item.kind === 'sounds') return folderName(item.path)
  if (item.kind === 'buttons') return ''
  if (item.kind === 'group') return item.title ?? ''
  if (item.kind === 'details') return item.title
  if (item.kind === 'git') return item.title ?? 'git'
  if (item.kind === 'select') return item.label ?? item.name
  if (item.label) return item.label
  switch (item.kind) {
    case 'function':
      return item.fn
    case 'reset':
      return t().run.resetLabel
    case 'exec':
      return (
        (item.scripts[execKindFor(item.scripts, platform)!] ?? Object.values(item.scripts)[0])
          ?.trim()
          .split('\n')[0] ?? ''
      )
    case 'url':
      return item.url.replace(/^\w+:\/\//, '').split(/[/?#]/)[0]
    case 'html':
    case 'markdown':
      return item.kind
    case 'excel':
    case 'powerpoint':
    case 'word':
    case 'open':
    case 'mdfile':
      return folderName(item.path)
    default:
      return assertNever(item)
  }
}

/**
 * icon を書かなかったときのアイコン（Lucide の名前）。ボタンでない項目は undefined。
 * `icon: ""` と書けばアイコンを出さない（呼び出し側で `??` を使うため）
 */
export function defaultIcon(item: Item): string | undefined {
  if (!isButton(item)) return undefined
  switch (item.kind) {
    case 'exec':
      return 'terminal'
    case 'url':
      return 'globe'
    case 'open':
      return looksLikeFile(item.path) ? 'file' : 'folder-open'
    case 'function':
      return 'code'
    case 'reset':
      return 'list-restart'
    case 'excel':
      return 'file-spreadsheet'
    case 'powerpoint':
      return 'presentation'
    case 'word':
      return 'file-text'
    default:
      return assertNever(item)
  }
}

/** 最後の要素に拡張子があればファイルとみなす（`.launcher` のように `.` 始まりだけならフォルダ） */
function looksLikeFile(p: string): boolean {
  return /.\.[^.]+$/.test(folderName(p))
}

/** url に params を URL エンコードして足す。url が不正なら例外 */
export function buildUrl(url: string, params?: Record<string, string>): string {
  const u = new URL(url)
  for (const [k, v] of Object.entries(params ?? {})) u.searchParams.append(k, v)
  return u.toString()
}

/** 子の項目も含めて、すべての項目を並び順（親 → 子）で返す */
export function walkItems(items: Item[]): Item[] {
  return items.flatMap((item) => ('items' in item ? [item, ...walkItems(item.items)] : [item]))
}

/** 項目の位置の並びを、実行中の照合に使う文字列にする */
export const pathKey = (path: number[]): string => path.join('.')

/** 位置の並び（`[2, 0]` は3番目の項目の中の1番目）で項目を探す */
export function itemAt(items: Item[], path: number[]): Item | undefined {
  let list = items
  let found: Item | undefined
  for (const i of path) {
    found = list[i]
    if (!found) return undefined
    list = 'items' in found ? found.items : []
  }
  return found
}

export type SelectItem = Extract<Item, { kind: 'select' }>

/** 記憶した値が無いときの値。default、無ければ最初の選択肢（数値の slider は min） */
export function selectDefault(item: SelectItem): string {
  if (item.default !== undefined) return item.default
  return item.range ? String(item.range.min) : (item.options[0]?.value ?? '')
}

/** 小数の桁数（0.25 なら 2） */
function decimals(n: number): number {
  const exp = /e-(\d+)$/.exec(String(n))
  if (exp) return Number(exp[1])
  const dot = String(n).indexOf('.')
  return dot < 0 ? 0 : String(n).length - dot - 1
}

/**
 * 数を数値の slider の値にする。範囲に寄せ、いちばん近い刻みに丸める。
 * 小数の誤差（0.1 + 0.2 など）が値の文字列に出ないよう、min と step の桁数で丸める
 */
export function snapToRange(n: number, range: SliderRange): number {
  const { min, max, step } = range
  const digits = Math.max(decimals(min), decimals(step))
  const steps = Math.round((Math.min(Math.max(n, min), max) - min) / step)
  const v = Number((min + steps * step).toFixed(digits))
  // 刻みが max で割り切れないとき、丸めで max を越えたら1つ戻す
  return v > max ? Number((v - step).toFixed(digits)) : v
}

/** 数値の slider の値が取りうる、いちばん長い文字数（− と小数点を含む。入力欄の幅に使う） */
export function rangeTextLength(range: SliderRange): number {
  const { min, max, step } = range
  const digits = Math.max(decimals(min), decimals(step))
  const whole = (n: number): number => String(Math.trunc(n)).length + (n < 0 && n > -1 ? 1 : 0)
  return Math.max(whole(min), whole(max)) + (digits > 0 ? digits + 1 : 0)
}

/** その値を select に入れられるか（選択肢にあるか。数値の slider は範囲と刻みに合う数か） */
export function isSelectValue(item: SelectItem, value: string): boolean {
  if (!item.range) return item.options.some((o) => o.value === value)
  const n = value.trim() === '' ? NaN : Number(value)
  return Number.isFinite(n) && String(snapToRange(n, item.range)) === value
}

/** 案件のすべての select（同じ ID は最初のもの） */
export function selectItems(project: Project): Map<string, SelectItem> {
  const map = new Map<string, SelectItem>()
  for (const page of project.pages) {
    for (const item of walkItems(page.items)) {
      if (item.kind === 'select' && !map.has(item.name)) map.set(item.name, item)
    }
  }
  return map
}

/**
 * select の値を決める。requested（画面で選んだ値・記憶した値）が選択肢にあればそれ、無ければ既定値。
 * 案件に無い ID は捨てる
 */
export function resolveSelections(
  project: Project,
  requested: Record<string, unknown> = {}
): Record<string, string> {
  const values: Record<string, string> = {}
  for (const [name, item] of selectItems(project)) {
    const v = requested[name]
    values[name] = typeof v === 'string' && isSelectValue(item, v) ? v : selectDefault(item)
  }
  return values
}

/**
 * 画面で使う select の値。画面で選んだ値 → 記憶した値（remember: true のものだけ）→ 既定値 の順に使う
 */
export function currentSelections(
  project: Project,
  remembered: Record<string, string> = {},
  chosen: Record<string, string> = {}
): Record<string, string> {
  const requested: Record<string, string> = {}
  for (const [name, item] of selectItems(project)) {
    if (item.remember && name in remembered) requested[name] = remembered[name]
  }
  return resolveSelections(project, { ...requested, ...chosen })
}
