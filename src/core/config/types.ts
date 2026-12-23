// 設定ファイルを読み込んで正規化したあとの形（仕様は docs/config.md）
import type { ConsoleRule } from '../console/rules'
import type { Lang } from '../i18n'
import type { Theme } from '../app/theme'
import type { ScmConfig } from '../git/types'
import type { InfoConfig } from '../info/types'
import type { GalleryListing, ImageFile } from '../media/types'
import type { ItemState, Page } from '../page/types'

export interface Project {
  title?: string
  cwd?: string
  /** 当てる CSS ファイル（未展開のパス）。案件 → ローカルの順 */
  styles: string[]
  /** function で読み込む JS（未展開のパス。フォルダなら中の .js すべて）。案件 → ローカルの順 */
  scripts: string[]
  /** 外部に開いてよい URL のスキーム（正規化済み）。省略時は DEFAULT_OPEN_SCHEMES（core/open/schemes.ts） */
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
  /** ページ ID → mdfile に書いたパス（未展開）ごとの中身。同じパスでも、ページの cwd で指す先が変わる */
  mdfiles: Record<string, Record<string, MarkdownFile>>
  /** ページ ID → image に書いたパス（未展開）ごとのファイル。URL は含めない */
  images: Record<string, Record<string, ImageFile>>
  /** gallery・sounds 項目の中身（鍵は core/media/gallery.ts の galleryKey） */
  galleries: Record<string, GalleryListing>
  diagnostics: Diagnostic[]
  /** メインが持つ項目の状態（beforeOpen で JS が変えた分も入る） */
  state?: ItemState
}
