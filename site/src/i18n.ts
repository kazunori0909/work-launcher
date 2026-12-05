import type { Lang } from '../../src/core/i18n'

// Web にだけ出す文言（トップ・ヘッダー・ドキュメントの枠）。ja が正、en は型で揃える。
// 章の本文はヘルプ（src/renderer/src/help/sections/）にある

const ja = {
  htmlLang: 'ja',
  siteDescription:
    '案件でよく使うコマンド・資料・URL をボタンにまとめる、Windows / macOS のデスクトップアプリ',
  nav: {
    docs: 'ドキュメント',
    try: '体験',
    releases: 'リリースノート',
    download: 'ダウンロード',
    github: 'GitHub'
  },
  hero: {
    badge: 'Windows / macOS ・ MIT ライセンス',
    title: ['案件のコマンドと資料を、', 'ボタン1つに。'],
    lead: 'リポジトリに YAML を置くだけで、ビルド・デプロイのスクリプト、仕様書、チケット起票の URL が1つの画面に並びます。チームの誰が開いても同じ手順です。',
    primary: 'ダウンロード',
    secondary: 'ドキュメントを読む'
  },
  features: {
    title: 'できること',
    items: [
      {
        icon: 'file-code',
        title: 'YAML を置くだけ',
        body: 'launcher/config.yaml にページとボタンを書きます。保存するとすぐ画面に反映されます。'
      },
      {
        icon: 'terminal',
        title: 'スクリプトをボタンで',
        body: 'bat・sh・PowerShell・Python をボタン1つで実行し、出力と終了コードをコンソールで見られます。'
      },
      {
        icon: 'link',
        title: 'URL を日本語のまま',
        body: '検索やチケット起票の URL を、パラメータを日本語のまま書けます。エンコードはアプリが行います。'
      },
      {
        icon: 'monitor',
        title: 'PC の情報を1画面で',
        body: 'OS・CPU・ツールのバージョン・レジストリの値などを並べ、テキストでコピーできます。'
      },
      {
        icon: 'users',
        title: 'チームで共有、自分で上書き',
        body: '共通の設定はリポジトリに、自分だけのボタンは config.local.yaml に。重ねて読みます。'
      },
      {
        icon: 'package',
        title: 'ポータブル版を同梱',
        body: 'Windows では exe をリポジトリに置けば、インストールせずにダブルクリックで開けます。'
      }
    ]
  },
  how: {
    title: 'しくみ',
    lead: '案件のフォルダに、空の work.launcher と launcher/config.yaml を置きます。書いた設定は、下のようなボタンになります。',
    tryIt: '見本のボタンは押せます。実行する内容が下に出ます。',
    tryPage: 'アプリの画面をまるごと触る'
  },
  shots: {
    title: '画面',
    hero: 'サンプル案件で Python のボタンを押したところ',
    main: 'ボタンを並べたページ',
    info: 'Info ページ（PC の情報）'
  },
  download: {
    title: 'ダウンロード',
    lead: 'GitHub の Releases から、使う環境に合ったファイルを選びます。',
    button: 'Releases を開く',
    files: [
      { os: 'Windows', name: 'win-x64-setup.exe', note: 'インストール版' },
      { os: 'Windows', name: 'win-x64-portable.exe', note: 'ポータブル版（インストール不要）' },
      { os: 'macOS', name: 'mac-apple-silicon-arm64.dmg', note: 'Apple Silicon（M1 以降）' },
      { os: 'macOS', name: 'mac-intel-x64.dmg', note: 'Intel' },
      { os: '', name: 'sample-<ver>.zip', note: '試しに使えるサンプル案件' }
    ],
    unsignedTitle: '初めて起動するとき',
    unsigned: [
      'アプリには署名がないため、OS が警告を出します。',
      'Windows: 「Windows によって PC が保護されました」と出たら、「詳細情報」→「実行」を押します。',
      'macOS: 「システム設定 > プライバシーとセキュリティ」を開き、WorkLauncher の「このまま開く」を押します（初回だけ）。'
    ]
  },
  docs: {
    menu: '目次',
    onThisPage: 'このページ',
    prev: '前へ',
    next: '次へ',
    platform: '見本の OS',
    edit: 'ヘルプの原稿を GitHub で見る'
  },
  try: {
    title: 'ブラウザで触ってみる',
    lead: 'ランチャーの画面のボタンを押すと、アプリで押したときに何が起こるかを吹き出しで説明します。この PC のファイルやコマンドには触れません。',
    project: 'デモ案件',
    mainTab: 'メイン',
    galleryTab: 'ギャラリー',
    soundsTab: 'サウンド',
    os: 'OS',
    chat: '何が起こるか',
    restart: 'はじめから',
    typing: '入力中',
    welcome: 'ボタンを押してみてください。アプリで押したときに何が起こるかを、ここで説明します。',
    clicked: (label: string) => `「${label}」を押した`,
    openedTab: (name: string) => `${name} タブを開いた`,
    switched: (os: string) => `OS を ${os} にした`,
    url: '既定のブラウザで、この URL を開きます。params の値は、アプリがエンコードして付けます。',
    tryOpen: 'このブラウザで開いてみる',
    example: 'この URL は例の場所（example.com）なので、ここでは開けません。',
    folder: (app: string) =>
      `${app}で、このフォルダを開きます。相対パスは作業フォルダから数えます。`,
    file: '既定のアプリで、このファイルを開きます。相対パスは作業フォルダから数えます。',
    officeRead: (app: string) => `${app}で、このファイルを読み取り専用で開きます。`,
    officeEdit: (app: string) => `${app}で、このファイルを編集できる形で開きます。`,
    officeOpen: (app: string) => `${app}で、このファイルを開きます。`,
    officeMac:
      'Office が入っていなければ、既定のアプリ（Numbers・Pages など）で開きます。readonly（読み取り専用）は Windows だけで効きます。',
    explorer: 'エクスプローラー',
    finder: 'Finder',
    exec: (shell: string) => `コンソールを開き、指定されたコマンドを ${shell} で実行します。`,
    confirmed: 'confirm に書いた確認を出し、OK を押したときだけ実行します。',
    stoppable: (stop: string) => `実行中は、コンソールの「${stop}」で止められます。`,
    stopped: '実行中のスクリプトを止めます。コンソールに「停止しました」と出ます。',
    expanded: (names: string) =>
      `${names} は、実行する前に値に置き換えます。置き換えたあとのコマンドは次のとおりです。`,
    failed:
      '終了コードが 0 以外なので、失敗として赤く出ます。行の色分けは console.yaml の rules で決めます（ここでは WARN と ERROR の行）。',
    console: '出力と終了コードは、下のコンソールに出ます。',
    infoNotice: 'デモの値です。この PC の情報は読んでいません。',
    confirmNote: '体験ページのため、実際には実行しません。',
    info: 'PC の情報を取って並べます（ここに出ているのは仮の値です）。設定の info に書いた環境変数・ツール・レジストリ（Windows だけ）も出ます。',
    infoCopy: (copy: string) =>
      `「${copy}」を押すと、全部をテキストで写せます。問い合わせのときに貼れます。`,
    infoUpdate: (check: string) =>
      `操作の行の右のアイコン（${check}）で、新しいバージョンがあるかを確かめられます。`,
    update: {
      check: (version: string) =>
        `押したときだけ、GitHub の最新のリリースを読んで、新しいバージョンがあるかを確かめます。アプリが自分から確かめに行くことはありません。ここでは、架空のバージョン ${version} があることにします。`,
      page: '変更内容（Release のページ）を、既定のブラウザで開きます。',
      install:
        'インストーラー（setup.exe）をダウンロードし、壊れていないかを digest で確かめます。そのあと、WorkLauncher を終了してインストーラーを起動するか確かめます。',
      portable: 'ポータブル版では、Release のページを開きます。新しい exe に置き換えて使います。',
      open: 'CPU に合う dmg をダウンロードし、壊れていないかを digest で確かめます。そのあと、WorkLauncher を終了して dmg を開くか確かめます。',
      applyInstall:
        'WorkLauncher を終了して、インストーラーを起動します。ここでは終了せず、はじめの状態に戻します。',
      applyOpen:
        'WorkLauncher を終了して、dmg を開きます。開いたウィンドウで、WorkLauncher を「アプリケーション」フォルダへドラッグして置き換えます。ここでは終了せず、はじめの状態に戻します。',
      cancel:
        '終了せずに、ダウンロードしたファイルのフォルダを開きます。もう一度ダウンロードを押すと、ダウンロードし直さずに、すぐに確認を出します。'
    },
    platform:
      'OS によって、動くボタンが変わります。bat は Windows だけで、ほかの OS では押せません。sh は Windows では Git Bash で動きます。',
    link: '既定のブラウザで、このリンクを開きます。',
    gallery: {
      tab: 'フォルダの画像と動画を並べます（gallery）。フォルダを見て並べるので、ファイルを足すと並べ直します。ここに出ているのはサンプル案件の絵で、設定は次のとおりです。',
      press:
        'タイルを押すと、画面の中に大きく出します（ここでも実際に動きます）。← → で前後の絵に送れます。'
    },
    sounds: {
      tab: 'フォルダの音声を一覧にします（sounds）。サブフォルダはパスの見出しで区切ります。ここに出ているのはサンプル案件の音で、設定は次のとおりです。',
      press:
        '▶ を押すと音を鳴らします（ここでも実際に鳴ります）。バーで聞く位置を変えられます。音量・ループ・再生速度は、sounds で共通の設定です。'
    },
    git: {
      tab: 'git のリポジトリを表に並べます。行ごとにいまのブランチと状態を出し、クローン・pull・ブランチの切り替えをボタンで行います。ここに出ているのは仮のリポジトリで、設定は次のとおりです。',
      press: 'ボタンを押すと、アプリが動かすコマンドを添えて、何が起こるかを説明します。',
      run: {
        clone:
          'コンソールを開き、git clone でクローンします。クローンする先の親フォルダは scm.root で決めます（省略時は作業フォルダの隣）。',
        pull: 'コンソールを開き、git pull でサーバーの変更を取り込みます。',
        reset:
          '確認を出してから、手元の変更と手元だけのコミットを捨てて、サーバーの状態に戻します。新しく作ったファイルは残します。',
        resetClean:
          '確認を出してから、サーバーの状態に戻し、新しく作ったファイルも消します。.gitignore に書いたファイルは残します。',
        checkout:
          'コンソールを開き、git checkout でブランチを切り替えます。一覧には手元のブランチだけを出します。'
      },
      runAfter: '終わると、表の状態を取り直します。',
      log: 'いまのブランチの直近30件を、分岐の図つきで画面に重ねて出します。Esc か外側のクリックで閉じます。',
      web: 'クローン元のページを、既定のブラウザで開きます。SSH の URL も https のページにします。',
      folder: (app: string) => `${app}で、このリポジトリのフォルダを開きます。`,
      terminal: (app: string) => `${app}を、このリポジトリのフォルダで開きます。`,
      macTerminal: 'ターミナル',
      tool: 'このボタンは組み込みではなく、launcher/config.yaml の scm.open で足したものです。書いたコマンドを、このリポジトリのフォルダで動かします。成功したときはコンソールに出しません。'
    }
  },
  releases: {
    title: 'リリースノート',
    lead: 'バージョンごとの変更です。上げる前に、使っているバージョンより新しい破壊的変更が無いかを確かめてください。',
    breakingIndex: '破壊的変更のあったバージョン',
    onlyBreaking: '破壊的変更のあるバージョンだけ表示',
    breakingBadge: '破壊的変更あり',
    github: 'GitHub の Release',
    kinds: { breaking: '破壊的変更', added: '新機能', changed: '変更', fixed: '修正' }
  },
  footer: 'MIT License'
}

export type SiteMessages = typeof ja

const en: SiteMessages = {
  htmlLang: 'en',
  siteDescription:
    'A desktop app for Windows and macOS that puts your project’s commands, documents and URLs on buttons',
  nav: {
    docs: 'Docs',
    try: 'Try it',
    releases: 'Releases',
    download: 'Download',
    github: 'GitHub'
  },
  hero: {
    badge: 'Windows / macOS · MIT License',
    title: ['Your project’s commands and docs,', 'one click away.'],
    lead: 'Put a YAML file in your repository, and build and deploy scripts, specs and issue-form URLs line up on one screen. Everyone on the team gets the same steps.',
    primary: 'Download',
    secondary: 'Read the docs'
  },
  features: {
    title: 'Features',
    items: [
      {
        icon: 'file-code',
        title: 'Just a YAML file',
        body: 'Write pages and buttons in launcher/config.yaml. Save it, and the screen updates right away.'
      },
      {
        icon: 'terminal',
        title: 'Scripts on buttons',
        body: 'Run bat, sh, PowerShell and Python with one click, and see the output and exit code in the console.'
      },
      {
        icon: 'link',
        title: 'No manual URL encoding',
        body: 'Write query parameters as plain values — spaces, symbols, any language. The app URL-encodes them for you.'
      },
      {
        icon: 'monitor',
        title: 'Your PC on one screen',
        body: 'See the OS, CPU, tool versions, registry values and more, and copy them as text.'
      },
      {
        icon: 'users',
        title: 'Shared, with your own extras',
        body: 'Keep the shared config in the repository and your own buttons in config.local.yaml. The app layers them.'
      },
      {
        icon: 'package',
        title: 'Portable build',
        body: 'On Windows, commit the exe to the repository and open it with a double-click, no install needed.'
      }
    ]
  },
  how: {
    title: 'How it works',
    lead: 'Put an empty work.launcher and launcher/config.yaml in your project folder. The config turns into buttons like these.',
    tryIt: 'The sample buttons can be clicked. What they would run is shown below them.',
    tryPage: 'Try the whole app screen'
  },
  shots: {
    title: 'Screens',
    hero: 'The sample project after clicking the Python button',
    main: 'A page of buttons',
    info: 'The Info page (your PC’s details)'
  },
  download: {
    title: 'Download',
    lead: 'Pick the file for your system from the Releases on GitHub.',
    button: 'Open Releases',
    files: [
      { os: 'Windows', name: 'win-x64-setup.exe', note: 'Installer' },
      { os: 'Windows', name: 'win-x64-portable.exe', note: 'Portable (no install)' },
      { os: 'macOS', name: 'mac-apple-silicon-arm64.dmg', note: 'Apple Silicon (M1 or later)' },
      { os: 'macOS', name: 'mac-intel-x64.dmg', note: 'Intel' },
      { os: '', name: 'sample-<ver>.zip', note: 'A sample project to try' }
    ],
    unsignedTitle: 'The first launch',
    unsigned: [
      'The app is not signed, so the OS shows a warning.',
      'Windows: when “Windows protected your PC” appears, click “More info”, then “Run anyway”.',
      'macOS: open “System Settings > Privacy & Security” and click “Open Anyway” for WorkLauncher (first time only).'
    ]
  },
  docs: {
    menu: 'Contents',
    onThisPage: 'On this page',
    prev: 'Previous',
    next: 'Next',
    platform: 'Sample OS',
    edit: 'See the help source on GitHub'
  },
  try: {
    title: 'Try it in your browser',
    lead: 'Click the buttons on the launcher screen, and a chat explains what the app would do. Nothing on your PC is touched.',
    project: 'Demo project',
    mainTab: 'Main',
    galleryTab: 'Gallery',
    soundsTab: 'Sounds',
    os: 'OS',
    chat: 'What happens',
    restart: 'Start over',
    typing: 'Typing',
    welcome: 'Click a button. I’ll explain here what the app does when you click it.',
    clicked: (label: string) => `Clicked “${label}”`,
    openedTab: (name: string) => `Opened the ${name} tab`,
    switched: (os: string) => `Switched the OS to ${os}`,
    url: 'Opens this URL in the default browser. The app URL-encodes the params values and appends them.',
    tryOpen: 'Open it in this browser',
    example: 'This URL points to an example address (example.com), so it can’t be opened here.',
    folder: (app: string) =>
      `Opens this folder in ${app}. Relative paths start from the work folder.`,
    file: 'Opens this file in its default app. Relative paths start from the work folder.',
    officeRead: (app: string) => `Opens this file read-only in ${app}.`,
    officeEdit: (app: string) => `Opens this file for editing in ${app}.`,
    officeOpen: (app: string) => `Opens this file in ${app}.`,
    officeMac:
      'Without Office, it opens in the default app (Numbers, Pages and so on). readonly works only on Windows.',
    explorer: 'File Explorer',
    finder: 'Finder',
    exec: (shell: string) => `Opens the console and runs the given command with ${shell}.`,
    confirmed: 'Shows the confirm message first, and runs only when you click OK.',
    stoppable: (stop: string) => `While it runs, you can stop it with “${stop}” in the console.`,
    stopped: 'Stops the running script. The console shows that it was stopped.',
    expanded: (names: string) =>
      `${names} is replaced with its value before running. The command after replacing is:`,
    failed:
      'The exit code isn’t 0, so it shows as failed in red. Line colors come from the rules in console.yaml (here, the WARN and ERROR lines).',
    console: 'The output and exit code appear in the console below.',
    infoNotice: 'These are demo values. Nothing is read from your PC.',
    confirmNote: 'This is a demo, so nothing actually runs.',
    info: 'Collects and lists your PC’s details (the values here are made up). The environment variables, tools and registry values (Windows only) listed under info in the config appear too.',
    infoCopy: (copy: string) =>
      `Click “${copy}” to copy everything as text, ready to paste into a support request.`,
    infoUpdate: (check: string) =>
      `The icon at the right of the button row (${check}) checks whether a new version is available.`,
    update: {
      check: (version: string) =>
        `Only when you click it, the app reads the latest release on GitHub to see whether a new version is available. It never checks on its own. Here, let’s pretend a made-up version ${version} is out.`,
      page: 'Opens the changes (the Release page) in the default browser.',
      install:
        'Downloads the installer (setup.exe) and verifies it with its digest. Then asks whether to quit WorkLauncher and start the installer.',
      portable:
        'The portable version opens the Release page instead. Replace the exe with the new one.',
      open: 'Downloads the dmg for your CPU and verifies it with its digest. Then asks whether to quit WorkLauncher and open the dmg.',
      applyInstall:
        'Quits WorkLauncher and starts the installer. Here, nothing quits; it goes back to the start.',
      applyOpen:
        'Quits WorkLauncher and opens the dmg. In the window that opens, drag WorkLauncher to the Applications folder to replace it. Here, nothing quits; it goes back to the start.',
      cancel:
        'Doesn’t quit, and opens the folder with the downloaded file. Click Download again, and it asks right away without downloading again.'
    },
    platform:
      'Which buttons work depends on the OS. bat runs only on Windows and can’t be clicked elsewhere. On Windows, sh runs with Git Bash.',
    link: 'Opens this link in the default browser.',
    gallery: {
      tab: 'Lists the images and videos in a folder (gallery). The app watches the folder, so adding a file updates the list. These are the sample project’s pictures, set up as follows.',
      press:
        'Click a tile to show it large inside the window (this really works here). Use ← → to move between pictures.'
    },
    sounds: {
      tab: 'Lists the audio files in a folder (sounds). Subfolders are separated by path headings. These are the sample project’s sounds, set up as follows.',
      press:
        'Click ▶ to play a sound (it really plays here). Use the bar to change the position. Volume, loop and speed are shared by all sounds items.'
    },
    git: {
      tab: 'Lists git repositories in a table. Each row shows the current branch and status, with buttons to clone, pull and switch branches. The repositories here are made up, configured as follows.',
      press: 'Press a button to see what happens, along with the commands the app runs.',
      run: {
        clone:
          'Opens the console and clones with git clone. The parent folder is set with scm.root (default: next to the working folder).',
        pull: 'Opens the console and brings in the server’s changes with git pull.',
        reset:
          'After asking, drops local changes and local-only commits to match the server. New files are kept.',
        resetClean:
          'After asking, matches the server and also deletes new files. Files listed in .gitignore are kept.',
        checkout:
          'Opens the console and switches branches with git checkout. Only local branches are listed.'
      },
      runAfter: 'When it finishes, the table refreshes its status.',
      log: 'Shows the last 30 commits of the current branch with a branch graph, over the screen. Press Esc or click outside to close.',
      web: 'Opens the repository page in the default browser. SSH URLs are turned into https pages too.',
      folder: (app: string) => `Opens this repository folder in ${app}.`,
      terminal: (app: string) => `Opens ${app} in this repository folder.`,
      macTerminal: 'Terminal',
      tool: 'This button isn’t built in. It was added with scm.open in launcher/config.yaml. It runs the command written there in this repository folder. Nothing is shown in the console when it succeeds.'
    }
  },
  releases: {
    title: 'Release notes',
    lead: 'Changes in each version. Before upgrading, check for breaking changes newer than the version you use.',
    breakingIndex: 'Versions with breaking changes',
    onlyBreaking: 'Show only versions with breaking changes',
    breakingBadge: 'Breaking changes',
    github: 'Release on GitHub',
    kinds: { breaking: 'Breaking changes', added: 'New', changed: 'Changed', fixed: 'Fixed' }
  },
  footer: 'MIT License'
}

export const SITE: Record<Lang, SiteMessages> = { ja, en }

/** サイト内のパス。ja は /、en は /en/ の下に置く */
export function href(lang: Lang, path = ''): string {
  const base = import.meta.env.BASE_URL.replace(/\/$/, '')
  return `${base}/${lang === 'en' ? 'en/' : ''}${path}`
}

/** [...lang] の getStaticPaths の値（ja は URL に言語を出さない） */
export const LANG_PARAMS: { lang: Lang; param: string | undefined }[] = [
  { lang: 'ja', param: undefined },
  { lang: 'en', param: 'en' }
]

export const REPO_URL = 'https://github.com/kazunori0909/work-launcher'
