import type { HelpGroup } from '../book'
import { ConsoleColors } from './ConsoleColors'
import { Disable } from './Disable'
import { Display } from './Display'
import { Edit } from './Edit'
import { Elements } from './Elements'
import { Errors } from './Errors'
import { Events } from './Events'
import { Functions } from './Functions'
import { Git } from './Git'
import { Info } from './Info'
import { Items } from './Items'
import { LicensesSection } from './LicensesSection'
import { Look } from './Look'
import { Media } from './Media'
import { Network } from './Network'
import { Security } from './Security'
import { SetValues } from './SetValues'
import { Start } from './Start'
import { Update } from './Update'
import { Variables } from './Variables'

/** 日本語のヘルプの章の一覧（正） */
export const HELP_JA: readonly HelpGroup[] = [
  {
    label: 'まず読む',
    sections: [
      { id: 'start', title: 'はじめに', Body: Start },
      { id: 'variables', title: '変数', Body: Variables },
      { id: 'edit', title: '設定ファイルの編集', Body: Edit },
      { id: 'errors', title: 'エラーが出たとき', Body: Errors },
      { id: 'update', title: 'アップデート', Body: Update },
      { id: 'network', title: 'ネットワーク', Body: Network },
      { id: 'security', title: 'セキュリティと個人情報', Body: Security },
      { id: 'licenses', title: 'ライセンス', Body: LicensesSection }
    ]
  },
  {
    label: '要素を追加する',
    sections: [
      { id: 'items', title: 'ボタンを追加', Body: Items },
      { id: 'elements', title: '選択肢', Body: Elements },
      { id: 'display', title: 'レイアウトと装飾', Body: Display },
      { id: 'media', title: 'メディア', Body: Media },
      { id: 'git', title: 'git のリポジトリ', Body: Git },
      { id: 'functions', title: '関数から呼び出す', Body: Functions }
    ]
  },
  {
    label: '要素を変更する',
    sections: [
      { id: 'disable', title: '要素の無効化', Body: Disable },
      { id: 'set-values', title: '値を変更する', Body: SetValues }
    ]
  },
  {
    label: '設定',
    sections: [
      { id: 'events', title: 'イベント', Body: Events },
      { id: 'console', title: 'コンソールの色分け', Body: ConsoleColors },
      { id: 'info', title: 'Info ページ', Body: Info },
      { id: 'look', title: 'タイトルと見た目', Body: Look }
    ]
  }
]
