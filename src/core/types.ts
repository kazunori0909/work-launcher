// 設定ファイルを読み込んで正規化したあとの形（仕様は docs/config.md）
import type { AlertKind } from './alert'
import type { ConsoleRule } from './console'
import type { GitRepo } from './git'
import type { Lang } from './i18n'
import type { Theme } from './theme'

export const EXEC_KINDS = ['bat', 'sh', 'powershell', 'python'] as const
export type ExecKind = (typeof EXEC_KINDS)[number]

export interface ItemCommon {
  id?: string
  label?: string
  icon?: string
  tooltip?: string
  confirm?: string
  when?: ItemWhen
}

/**
 * enabledWhen・disabledWhen（select の ID → 値の並び）。値の並びは「どれか」、ID を並べると「すべて」。
 * checkbox は true / false でも書ける。enabled なら合うときだけ押せる、そうでなければ合うときに押せない
 */
export interface ItemWhen {
  enabled: boolean
  values: Record<string, Array<string | boolean>>
}

export type Item =
  | (ItemCommon & { kind: 'function'; fn: string })
  | (ItemCommon & { kind: 'excel' | 'powerpoint' | 'word'; path: string; readonly: boolean })
  | (ItemCommon & { kind: 'open'; path: string })
  | (ItemCommon & {
      kind: 'exec'
      scripts: Partial<Record<ExecKind, string>>
      cwd?: string
      env?: Record<string, string>
      encoding?: string
    })
  | (ItemCommon & { kind: 'html' | 'markdown'; content: string })
  | (ItemCommon & { kind: 'mdfile'; path: string })
  | (ItemCommon & { kind: 'url'; url: string; params?: Record<string, string> })
  /** 押すと ids の select・radio・checkbox を初期値に戻す（ctx.reset と同じ） */
  | (ItemCommon & { kind: 'reset'; ids: string[] })
  | { kind: 'group'; id?: string; icon?: string; title?: string; when?: ItemWhen; items: Item[] }
  | { kind: 'buttons'; id?: string; when?: ItemWhen; items: Item[] }
  /** 折りたたみ。text（書いたままの文）を先に、items を後に出す */
  | {
      kind: 'details'
      id?: string
      icon?: string
      title: string
      text?: string
      open: boolean
      /** 枠で囲む */
      frame: boolean
      items: Item[]
    }
  | (ItemCommon & {
      kind: 'select'
      /** select の ID。`${select:ID}` で参照する（id と同じ値） */
      name: string
      /** 画面での出し方。radio・checkbox も値の扱いは select と同じ（checkbox は on・off の2択） */
      control: SelectControl
      options: SelectOption[]
      default?: string
      remember: boolean
      /** 画面で値を変えたときに呼ぶ関数（scripts の関数名） */
      change?: string
    })
  /**
   * 画像。width は CSS の長さ（px か %）。zoom なら押すとウィンドウの中で拡大する。
   * label は画像の代わりの文字（alt）
   */
  | {
      kind: 'image'
      id?: string
      path: string
      label?: string
      tooltip?: string
      width?: string
      zoom: boolean
    }
  /**
   * フォルダの画像・動画を並べる。path は未展開（相対は workDir 起点）。
   * size はタイルの幅（px。justified では行の高さ）、aspect は grid のタイルの比率（CSS の aspect-ratio）
   */
  | {
      kind: 'gallery'
      id?: string
      path: string
      layout: GalleryLayout
      size: number
      aspect: string
      /** タイルの下にファイル名を出す */
      caption: boolean
      sort: GallerySort
      /** 出すファイル名のワイルドカード。省略時は画像と動画 */
      files?: string[]
      /** サブフォルダも見て、フォルダごとに見出しで区切る */
      subfolders: boolean
    }
  /**
   * フォルダの音声を並べる。サブフォルダはフォルダのパスの見出しで区切る。path は未展開（相対は workDir 起点）。
   * 見出しは最初は閉じておき、expanded なら全部開いておく（ファイルが多くても見通せるように）
   */
  | {
      kind: 'sounds'
      id?: string
      path: string
      sort: GallerySort
      /** 出すファイル名のワイルドカード。省略時は音声 */
      files?: string[]
      expanded: boolean
      /** 枠の幅（CSS の px か %）。省略時は既定の幅 */
      width?: string
    }
  /** アラート（note・tip などの項目）。text は書いたままの文 */
  | { kind: 'alert'; id?: string; level: AlertKind; text: string }
  /** git のリポジトリの表。クローンする先の親フォルダと fetch の間隔は、最上位の scm で決める */
  | { kind: 'git'; id?: string; icon?: string; title?: string; repos: GitRepo[] }
  | { kind: 'break'; id?: string }
  | { kind: 'heading'; id?: string; text: string }
  | { kind: 'error'; id?: string; message: string }

/** switch で全部の種類を書いたことを型で確かめる（種類を足すと、ここがコンパイルエラーになる） */
export function assertNever(value: never): never {
  throw new Error(`想定していない値です: ${JSON.stringify(value)}`)
}

/** select と同じ扱いになる種類キー */
export const SELECT_CONTROLS = ['select', 'radio', 'checkbox'] as const
export type SelectControl = (typeof SELECT_CONTROLS)[number]

export interface SelectOption {
  label: string
  value: string
}

export const GALLERY_LAYOUTS = ['grid', 'masonry', 'justified'] as const
export type GalleryLayout = (typeof GALLERY_LAYOUTS)[number]
export const GALLERY_SORTS = ['name', 'date'] as const
export type GallerySort = (typeof GALLERY_SORTS)[number]

/** ギャラリーに並べる1ファイル */
export interface GalleryFile {
  /** ギャラリーのフォルダからの相対パス（`/` 区切り） */
  path: string
  name: string
  media: 'image' | 'video' | 'audio' | 'other'
  /** 更新日時（ミリ秒）。画面のキャッシュを捨てるのに使う */
  mtime: number
  /** 画像の幅と高さ（justified のときだけメインが読む。読めなければ無い） */
  width?: number
  height?: number
}

/** ギャラリーの1フォルダ分。dir はギャラリーのフォルダからの相対（空ならそのフォルダ） */
export interface GallerySection {
  dir: string
  files: GalleryFile[]
}

/** メインが読んだギャラリーの中身 */
export interface GalleryListing {
  /** ファイルを配るときの番号（wl-file://gallery/<id>/…） */
  id: number
  /** フォルダの絶対パス */
  dir: string
  sections: GallerySection[]
  /** 上限（GALLERY_LIMIT）を超えて、出していないファイルがある */
  truncated: boolean
  /** フォルダが無い・読めない */
  missing: boolean
}

/** 子の項目を持つ項目 */
export type ItemContainer = Extract<Item, { items: Item[] }>

/** ボタングループの中に置ける項目の種類 */
export const BUTTON_KINDS = [
  'function',
  'excel',
  'powerpoint',
  'word',
  'open',
  'exec',
  'url',
  'reset'
] as const
export type ButtonItem = Extract<Item, { kind: (typeof BUTTON_KINDS)[number] }>

/** ボタンになる項目か（BUTTON_KINDS の種類） */
export const isButton = (item: Item): item is ButtonItem =>
  (BUTTON_KINDS as readonly string[]).includes(item.kind)

export interface Page {
  id: string
  title?: string
  icon?: string
  cwd?: string
  items: Item[]
  /** ローカル設定でだけ意味を持つ。合成後は残らない */
  replace?: boolean
}

export interface InfoTool {
  name: string
  command?: string
  pattern?: string
  /** 同じ名前のツールを Info に出さない（ローカル設定で案件のツールを消すときに書く） */
  hidden?: boolean
}

/** 表示するレジストリの値（Windows だけ） */
export interface InfoRegistry {
  name: string
  /** `HKLM\キー\値の名前`。`\` で終われば既定値 */
  path: string
}

export interface InfoConfig {
  /** 未指定は true として扱う */
  drives?: boolean
  env: string[]
  tools: InfoTool[]
  registry: InfoRegistry[]
}

/** リポジトリの表（git など）の、案件で1つの設定。書いていない値は undefined（既定は core/git.ts） */
/** scm.open の1つ。git の表の「…」の一覧に足し、リポジトリのフォルダで動かす */
export interface ScmOpen {
  label: string
  icon?: string
  scripts: Partial<Record<ExecKind, string>>
}

export interface ScmConfig {
  /** クローンする先の親フォルダ（未展開。相対は workDir 起点） */
  root?: string
  /** config.yaml と config.local.yaml の分をつないだもの */
  open: ScmOpen[]
  git: {
    /** ページを開いている間にサーバーの状態を取りに行く間隔（秒。0 なら取りに行かない） */
    fetch?: number
  }
}

export interface Project {
  title?: string
  cwd?: string
  /** 当てる CSS ファイル（未展開のパス）。案件 → ローカルの順 */
  styles: string[]
  /** function で読み込む JS（未展開のパス。フォルダなら中の .js すべて）。案件 → ローカルの順 */
  scripts: string[]
  /** 外部に開いてよい URL のスキーム（正規化済み）。省略時は DEFAULT_OPEN_SCHEMES（core/schemes.ts） */
  openSchemes?: string[]
  scm?: ScmConfig
  pages: Page[]
  info: InfoConfig
}

export interface Diagnostic {
  level: 'error' | 'warning'
  file: string
  line?: number
  message: string
}

/** mdfile で読んだ md */
export interface MarkdownFile {
  /** launcherDir からの相対パス（`/` 区切り）。案件フォルダの外なら undefined */
  path?: string
  /** ファイルが無ければ undefined */
  text?: string
}

/** メインプロセスから画面に渡す、読み込み結果 */
export interface ProjectView {
  launcherDir?: string
  /** 最上位の cwd から決めた作業フォルダ（ヘルプに値を出す） */
  workDir?: string
  platform: string
  project?: Project
  /** styles を読んだ中身 */
  css: string[]
  consoleRules: ConsoleRule[]
  /** WorkLauncher のバージョン（ヘッダーの右端に出す） */
  appVersion?: string
  /** 表示の言語（メインが決め、画面はこれに合わせる） */
  lang?: Lang
  /** 案件で選んだテーマ（アプリのユーザーデータから読む。案件を開いていなければ system） */
  theme?: Theme
  /** remember: true の select で記憶している値（ID → 値。アプリのユーザーデータから読む） */
  remembered?: Record<string, string>
  /** mdfile に書いたパス（未展開）ごとの中身 */
  mdfiles: Record<string, MarkdownFile>
  /** gallery・sounds 項目の中身（鍵は core/gallery.ts の galleryKey） */
  galleries: Record<string, GalleryListing>
  diagnostics: Diagnostic[]
  /** メインが持つ項目の状態（beforeOpen で JS が変えた分も入る） */
  state?: ItemState
}

/** 画面で押せない項目。all なら全部、そうでなければ ids（項目の id・select の ID）に当たるもの */
export interface DisabledItems {
  all: boolean
  ids: string[]
}

/** ウィンドウごとの項目の状態（JS の ctx.set・ctx.enable・ctx.disable で変わる） */
export interface ItemState {
  /** select の値（ID → 値） */
  select: Record<string, string>
  disabled: DisabledItems
}

/** アプリに入っているサードパーティのライブラリ（scripts/licenses.mjs がビルド時に集める） */
export interface ThirdPartyLicense {
  name: string
  version: string
  /** package.json の license（SPDX の式） */
  license: string
  /** LICENSE ファイルの本文。無ければ空 */
  text: string
}
