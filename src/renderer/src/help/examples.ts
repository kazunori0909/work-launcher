import type { Item } from '../../../core/page/types'

// ヘルプに載せる書き方の例。yaml は items: の下に書く内容。
// 見本のボタンは、yaml をビルドのときに読み込んだ項目から描く（→ exampleItems.ts）

export interface Example {
  yaml: string
  /** 項目を手で書くときだけ（わざと誤りを書いた見本など）。省くと yaml を読み込んだ項目を出す */
  items?: Item[]
  /** 見本で描けない項目（案件のファイルを読む image など）の代わりに、表示の欄へ出す文 */
  preview?: string
}

export const EXAMPLES = {
  exec: {
    yaml: `- bat: build.bat
  label: ビルド
  icon: hammer`
  },
  execOptions: {
    yaml: `- sh: |
    ./setup.sh
    ./build.sh --release
  label: リリースビルド
  cwd: tools
  env:
    BUILD_MODE: release
  confirm: リリースビルドを実行しますか？`
  },
  execScripts: {
    yaml: `- powershell: |
    $files = Get-ChildItem -File
    Write-Output "ファイル数: $($files.Count)"
  label: ファイルを数える
- python: |
    import platform
    print(f"Python {platform.python_version()}")
  label: Python のバージョン`
  },
  open: {
    yaml: `- open: docs
  label: 資料フォルダ
  icon: folder-open
- open: \${launcherDir}/README.md
  icon: file-text`
  },
  office: {
    yaml: `- excel: docs/仕様書.xlsx
  readonly: true
- powerpoint: docs/説明.pptx
- word: docs/手順書.docx`
  },
  url: {
    yaml: `- url: https://www.google.com/search
  params:
    q: WorkLauncher 使い方
  label: 検索
  icon: search`
  },
  function: {
    yaml: `- function: openLogFolder
  label: ログを開く
  icon: scroll-text`
  },
  embed: {
    yaml: `- md: |
    **ビルドの前に** VPN につなぐ。手順は [setup.md](docs/setup.md)
- html: |
    <span style="color: #cf222e">本番環境に注意</span>`
  },
  details: {
    yaml: `- details: 古い手順について
  text: |
    2025 年までの手順です。
    いまは使いません。
- details: 管理者向け
  expanded: true
  frame: true
  items:
    - note: 管理者だけが使います
    - { bat: setup.bat, label: セットアップ }`
  },
  alert: {
    yaml: `- note: メモ。流し読みでも知っておいてほしいこと
- tip: ヒント。知っていると楽になること
- important: 重要。目的を果たすのに要ること
- warning: 警告。すぐに気をつけてほしいこと
- caution: 注意。操作のリスク`
  },
  alertMd: {
    yaml: `- md: |
    > [!WARNING]
    > 本番のデータを消します。**実行する前に** [バックアップ](docs/backup.md) を取ってください。`
  },
  layout: {
    yaml: `- heading: ビルド
- { bat: build.bat, label: ビルド }
- { bat: test.bat, label: テスト }
- break
- { bat: clean.bat }
- heading: 資料
- { open: docs, label: 資料フォルダ }`
  },
  group: {
    yaml: `- group: # 見出しなし
  items:
    - { bat: build.bat, label: ビルド }
    - { bat: test.bat, label: テスト }
- group: 資料
  icon: folder
  items:
    - { open: docs, label: 資料フォルダ }`
  },
  buttons: {
    yaml: `- buttons:
    - excel: docs/見積書.xlsx
      readonly: true
    - excel: docs/見積書.xlsx
      label: ''
      icon: pencil-line
      tooltip: 編集モードで開く`
  },
  select: {
    yaml: `- select: target
  label: 接続先
  options:
    - dev
    - { label: 本番, value: prod }
  remember: true
- sh: ./deploy.sh \${select:target}
  label: デプロイ
  confirm: \${select:target} にデプロイしますか？`
  },
  radio: {
    yaml: `- radio: mode
  label: モード
  options: [debug, release]
  default: release
- sh: ./build.sh \${select:mode}
  label: ビルド`
  },
  checkbox: {
    yaml: `- checkbox: dry
  label: 試しに実行
  on: --dry-run
  off: ''
  default: true
- sh: ./deploy.sh \${select:dry}
  label: デプロイ`
  },
  slider: {
    yaml: `- slider: volume
  label: 音量
  min: 0
  max: 100
  step: 5
  default: 50
  input: true
- slider: log-level
  label: ログ
  options: [low, middle, high]
  default: middle
- sh: ./play.sh \${select:volume} \${select:log-level}
  label: 再生`
  },
  when: {
    yaml: `- radio: mode
  label: モード
  options: [debug, release]
- group: デバッグ用
  disabledWhen: { mode: release }
  items:
    - checkbox: log
      label: ログを残す
    - sh: ./debug.sh
      label: デバッグ実行
      enabledWhen: { log: true }`
  },
  reset: {
    yaml: `- group: デバッグ用
  id: debug-tools
  items:
    - select: log-level
      label: ログ出力レベル
      options: [low, middle, high]
      default: middle
    - checkbox: log-file
      label: ファイルにも書く
    - reset: debug-tools`
  }
} satisfies Record<string, Example>

/** チートシートの1行。name は種類、note は一言の説明 */
export interface Cheat extends Example {
  name: string
  /** 同じ書き方のほかの種類（種類の欄に1行ずつ並べる） */
  also?: string[]
  /** 種類の下に出す短い説明。名前で分かるものは書かない */
  note?: string
  /** 同じ種類の見本をさらに並べるとき（種類の欄を共有して、コードと表示を1組ずつ下に足す） */
  more?: Example[]
}

/** 「ボタンを追加」の先頭に出すチートシート。省略できる属性は書かない */
export const ITEM_CHEATS: Cheat[] = [
  {
    name: 'bat',
    note: 'cmd で実行\n（Windows）',
    yaml: '- { bat: build.bat, label: ビルド }',
    more: [
      {
        yaml: `- bat: |
    cd docs
    dir
  label: 資料の一覧`
      }
    ]
  },
  {
    name: 'sh',
    note: 'bash で実行',
    yaml: '- { sh: ./build.sh, label: ビルド }'
  },
  {
    name: 'powershell',
    note: 'PowerShell で実行',
    yaml: '- { powershell: Get-Date, label: 日付 }'
  },
  {
    name: 'python',
    note: 'Python で実行',
    yaml: '- { python: main.py, label: 実行 }'
  },
  {
    name: 'open',
    note: 'ファイル・フォルダを開く',
    yaml: '- open: docs'
  },
  {
    name: 'excel',
    also: ['powerpoint', 'word'],
    note: 'Office で開く',
    yaml: '- excel: docs/仕様書.xlsx'
  },
  {
    name: 'url',
    note: 'ブラウザで開く',
    yaml: '- url: https://example.com'
  },
  {
    name: 'function',
    note: 'JS の関数を呼ぶ',
    yaml: '- function: openLogFolder'
  }
]

/** 「選択肢」の先頭に出すチートシート。値は ${select:ID} で使う */
export const ELEMENT_CHEATS: Cheat[] = [
  {
    name: 'select',
    note: 'ドロップダウン',
    yaml: '- select: target\n  options: [dev, prod]'
  },
  {
    name: 'radio',
    note: '横に並べて選ぶ',
    yaml: '- radio: mode\n  options: [debug, release]'
  },
  {
    name: 'checkbox',
    note: '既定はオフ',
    yaml: '- checkbox: dry\n  label: 試しに実行'
  },
  {
    name: 'slider',
    note: '数値か選択肢をつまみで',
    yaml: '- slider: volume\n  min: 0\n  max: 100'
  }
]

/** 「レイアウトと装飾」の先頭に出すチートシート */
export const LAYOUT_CHEATS: Cheat[] = [
  {
    name: 'heading',
    note: '見出し',
    yaml: '- heading: ビルド'
  },
  {
    name: 'break',
    note: 'ここで改行',
    yaml: `- { bat: a.bat }
- break
- { bat: b.bat }`
  },
  {
    name: 'group',
    note: '枠で囲む',
    yaml: `- group: 資料
  items:
    - open: docs`
  },
  {
    name: 'buttons',
    note: 'ボタンをくっつける',
    yaml: `- buttons:
    - { bat: build.bat, label: ビルド }
    - { bat: test.bat, label: テスト }`
  },
  {
    name: 'details',
    note: '押すと開閉する',
    yaml: `- details: 古い手順
  text: いまは使いません`
  },
  {
    name: 'note',
    also: ['tip', 'important', 'warning', 'caution'],
    note: '色付きの注意書き',
    yaml: '- note: ビルドに 10 分ほどかかります'
  },
  {
    name: 'md',
    note: 'Markdown の文章',
    yaml: '- md: "**太字** の説明"'
  },
  {
    name: 'html',
    note: 'HTML の文章',
    yaml: '- html: <b>注意</b>'
  }
]

export const MEDIA_CHEATS: Cheat[] = [
  {
    name: 'image',
    note: '画像を出す',
    yaml: `- image: launcher/img/構成図.png
  width: 50%`,
    preview: '画像: launcher/img/構成図.png（ページの幅の半分で出します）'
  },
  {
    name: 'gallery',
    note: 'フォルダの画像と動画を並べる',
    yaml: `- gallery: docs/screenshots
  layout: justified`
  },
  {
    name: 'sounds',
    note: 'フォルダの音声をツリーで並べて聞く',
    yaml: `- sounds: assets/audio`
  }
]
