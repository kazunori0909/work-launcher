// メインと画面の IPC の約束。チャンネル名と型はここだけに書き、プリロードとメインはここから作る。
// 画面とメインの両方から使うため、型と定数だけを置く（node: モジュール・Electron に依存させない）
import type { GitCommit, GitOpenTarget, GitRepoStatus, GitRunAction } from '../git/git'
import type { SystemInfo } from '../info/types'
import type { ExecKind } from '../run/types'
import type { ItemState } from '../page/types'
import type { ProjectView } from '../config/types'
import type { ThirdPartyLicense } from '../app/types'
import type { Lang } from '../i18n'
import type { Theme } from '../app/theme'
import type { UpdateView } from '../update/update'

export type RunEvent =
  /** function（scripts.js）からの知らせ。error のときだけコンソールを開く */
  | { type: 'message'; level: 'info' | 'error'; text: string }
  | {
      type: 'start'
      runId: number
      label: string
      /** 押した項目のページ。function から始めた実行には無い */
      pageId?: string
      /** 項目の位置の並び（入れ子なら外側から） */
      path?: number[]
      kind: ExecKind
      /** 実行を始める作業フォルダ（絶対パス） */
      cwd: string
      /** 実行する本文（変数を置き換えた後） */
      script: string
    }
  | { type: 'output'; runId: number; stream: 'stdout' | 'stderr'; lines: string[] }
  | {
      type: 'exit'
      runId: number
      label: string
      code: number | null
      signal: string | null
      /** 起動できなかったときの理由 */
      error?: string
    }

/** 失敗したときだけ error が入る */
export type ActionResult = { error?: string }

/** 画面からメインに頼む処理（invoke）。画面からは window.launcher の同じ名前の関数で呼ぶ */
export interface InvokeApi {
  /** 開いている案件を読む（ウィンドウが見つからなければ undefined） */
  loadProject(): Promise<ProjectView | undefined>
  /** 「案件を開く…」のダイアログ。開始画面から呼ぶとそのウィンドウで開き、それ以外は新しいウィンドウで開く */
  openProjectDialog(): Promise<void>
  /** 最近開いた案件を開く（開き方は openProjectDialog と同じ） */
  openProject(launcherDir: string): Promise<ActionResult>
  /** 最近開いた案件のフォルダ（新しい順） */
  listRecent(): Promise<string[]>
  /** path は項目の位置の並び（入れ子なら外側から）、select は画面で選んでいる値 */
  run(
    pageId: string,
    path: number[],
    select: Record<string, string>
  ): Promise<{ runId: number } | { error: string }>
  stop(runId: number): Promise<void>
  /** 実行系以外の項目を動かす */
  activate(pageId: string, path: number[], select: Record<string, string>): Promise<ActionResult>
  /** 案件フォルダを開く（ヘルプから使う） */
  openProjectFolder(): Promise<ActionResult>
  /** アプリの保存フォルダ（userData）を、親フォルダで選んだ状態で見せる（ヘルプから使う） */
  showDataFolder(): Promise<void>
  /** launcher/config.local.yaml の雛形を作る（ヘルプから使う）。作れた・既にあるはメインがポップアップで知らせる */
  createLocalConfig(): Promise<ActionResult>
  /** md・html のリンクを開く（baseDir は相対パスの起点） */
  openLink(href: string, baseDir: string): Promise<ActionResult>
  /** Info ページの値を集める（ツールの確認で数秒かかることがある） */
  getInfo(): Promise<SystemInfo>
  /** アプリに入っているサードパーティのライブラリとライセンス文（開発中は空のことがある） */
  listLicenses(): Promise<ThirdPartyLicense[]>
  /**
   * select の値を画面で変えた。remember: true なら記憶し（メインで選択肢にあるか確かめる）、
   * change があればその関数を呼ぶ（前の change が終わってから）。select は変えたあとのすべての値
   */
  changeSelection(
    name: string,
    value: string,
    change: string | undefined,
    select: Record<string, string>
  ): Promise<ActionResult>
  /** 閉じるのを待っている beforeClose を止めて、すぐ閉じる */
  closeNow(): Promise<void>
  /** 表示の言語を変えて記憶する。開いているすべてのウィンドウを読み直して知らせる */
  setLang(lang: Lang): Promise<void>
  /**
   * git 項目のリポジトリの状態を取る。fetch ならサーバーの状態も取りに行ってから見る。
   * 並びは項目の repos と同じ
   */
  gitStatus(
    pageId: string,
    path: number[],
    fetch: boolean
  ): Promise<{ repos: GitRepoStatus[] } | { error: string }>
  /** git 項目の index 番目のリポジトリで操作をし、コンソールに出す。branch は checkout の先 */
  gitRun(
    pageId: string,
    path: number[],
    index: number,
    action: GitRunAction,
    branch?: string
  ): Promise<{ runId: number } | { error: string }>
  /** 切り替えられるブランチ（手元のもの） */
  gitBranches(
    pageId: string,
    path: number[],
    index: number
  ): Promise<{ branches: string[] } | { error: string }>
  /** 直近の履歴（LOG_COUNT 件）。all なら全ブランチ */
  gitLog(
    pageId: string,
    path: number[],
    index: number,
    all?: boolean
  ): Promise<{ commits: GitCommit[] } | { error: string }>
  /** リポジトリのフォルダを、ファイラー・ターミナルで開く */
  gitOpen(
    pageId: string,
    path: number[],
    index: number,
    target: GitOpenTarget
  ): Promise<ActionResult>
  /** scm.open の tool 番目を、リポジトリのフォルダで動かす。失敗したときだけ理由を返す */
  gitTool(pageId: string, path: number[], index: number, tool: number): Promise<ActionResult>
  /**
   * gallery 項目のファイル（フォルダからの相対パス）を OS の既定のアプリで開く。
   * file が空ならフォルダを開く
   */
  galleryOpen(pageId: string, path: number[], file: string): Promise<ActionResult>
  /** 開いている案件のテーマを記憶する（画面にはその画面が当てる）。案件を開いていなければ何もしない */
  setTheme(theme: Theme): Promise<void>
  /** アプリのアップデートの状態（いまのバージョン・確かめた結果） */
  getUpdate(): Promise<UpdateView>
  /** 新しいバージョンを確かめる。結果は onUpdateChanged で届く */
  checkUpdate(): Promise<void>
  /**
   * 新しいバージョンを落として digest と照らす。ready なら、画面で終了してよいか確かめてから applyUpdate を呼ぶ。
   * 落とす配布物が無い（ポータブル版など）ときは Release のページを開いて終える
   */
  downloadUpdate(): Promise<ActionResult & { ready?: boolean }>
  /** 落とした配布物を開いてアプリを終える（open が false なら、終えずにファイルをフォルダで見せる） */
  applyUpdate(open: boolean): Promise<ActionResult>
  /** Release のページを既定のブラウザで開く */
  openUpdatePage(): Promise<void>
}

export const INVOKE_CHANNELS = {
  loadProject: 'project:load',
  openProjectDialog: 'project:openDialog',
  openProject: 'project:open',
  listRecent: 'recent:list',
  run: 'run:start',
  stop: 'run:stop',
  activate: 'item:activate',
  openProjectFolder: 'project:openFolder',
  createLocalConfig: 'project:createLocalConfig',
  showDataFolder: 'app:showDataFolder',
  openLink: 'link:open',
  getInfo: 'info:get',
  listLicenses: 'licenses:list',
  changeSelection: 'select:change',
  closeNow: 'window:closeNow',
  setLang: 'lang:set',
  setTheme: 'theme:set',
  gitStatus: 'git:status',
  gitRun: 'git:run',
  gitBranches: 'git:branches',
  gitLog: 'git:log',
  gitOpen: 'git:open',
  gitTool: 'git:tool',
  galleryOpen: 'gallery:open',
  getUpdate: 'update:get',
  checkUpdate: 'update:check',
  downloadUpdate: 'update:download',
  applyUpdate: 'update:apply',
  openUpdatePage: 'update:openPage'
} as const satisfies Record<keyof InvokeApi, string>

/** メインから画面への知らせ（チャンネル → 中身） */
export interface EventPayloads {
  'run:event': RunEvent
  /** 設定ファイルが変わって読み直したとき */
  'project:changed': ProjectView
  /** 閉じる前の beforeClose を待っている（しばらく終わらないとき） */
  'project:closing': undefined
  /** JS（ctx.set・ctx.enable・ctx.disable）が項目の状態を変えた */
  'project:state': ItemState
  /** アップデートの状態が変わった（すべてのウィンドウに送る） */
  'update:changed': UpdateView
}

/** 知らせを受ける関数。戻り値を呼ぶと購読をやめる */
export interface EventApi {
  onRunEvent(listener: (event: RunEvent) => void): () => void
  onProjectChanged(listener: (view: ProjectView) => void): () => void
  onClosing(listener: () => void): () => void
  onStateChanged(listener: (state: ItemState) => void): () => void
  onUpdateChanged(listener: (view: UpdateView) => void): () => void
}

export const EVENT_CHANNELS = {
  onRunEvent: 'run:event',
  onProjectChanged: 'project:changed',
  onClosing: 'project:closing',
  onStateChanged: 'project:state',
  onUpdateChanged: 'update:changed'
} as const satisfies Record<keyof EventApi, keyof EventPayloads>

export type LauncherApi = InvokeApi & EventApi
