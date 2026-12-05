import type { ExecKind } from '../run/types'

/** scm.open の1つ。git の表の「…」の一覧に足し、リポジトリのフォルダで動かす */
export interface ScmOpen {
  label: string
  icon?: string
  scripts: Partial<Record<ExecKind, string>>
}

/** リポジトリの表（git など）の、案件で1つの設定。書いていない値は undefined（既定は core/git/git.ts） */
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
