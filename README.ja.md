# WorkLauncher

[English](README.md) | 日本語

WorkLauncher は、案件でよく使うコマンド・資料・URL をボタンにまとめておくデスクトップアプリです。Windows と macOS で動きます。

**[ドキュメント](https://kazunori0909.github.io/work-launcher/)** ・ **[ブラウザで試す](https://kazunori0909.github.io/work-launcher/try/)** ・ **[ダウンロード](../../releases)**

<img src="docs/images/sample.png" alt="Python のボタンを押したあとのサンプル案件の画面" width="640">

画像は英語の画面です。画面の右上で日本語に切り替えられます。

## 特長

- 案件のリポジトリに YAML を置くだけで、ページとボタンが並ぶ
- bat / sh / PowerShell / Python のスクリプトを、ボタン1つで実行して結果を見られる
- 検索やチケット起票の URL を、日本語のパラメータのまま書ける
- 案件のリポジトリを表にまとめ、クローン・pull・履歴をボタンで扱える
- PC の情報（OS・CPU・ツールのバージョン・Windows のレジストリなど）を1画面で確かめ、テキストでコピーできる
- 画面とヘルプは日本語と英語で切り替えられる（ライト・ダークも選べる）

## しくみ

案件のリポジトリに、次のファイルを置きます。

```
my-project/
  work.launcher        # 空のファイル。ダブルクリックで起動する
  launcher/
    config.yaml        # ページとボタンの定義（チームで共有する）
    config.local.yaml  # 自分の PC だけで使うボタン（任意）
```

いちばん小さい `config.yaml` は、次のとおりです。

```yaml
pages:
  - id: main
    title: メイン
    items:
      - url: https://example.com/wiki
        label: チームの Wiki
```

`work.launcher` をダブルクリックすると WorkLauncher が起動し、その案件のボタンが並びます。`config.yaml` を書き換えて保存すると、すぐに画面へ反映されます。設定の書き方は、アプリの「ヘルプ」タブと [Web サイト](https://kazunori0909.github.io/work-launcher/docs/start/)に見本つきで載っています。

## できること

ここに載せている画面は、Releases で配っているサンプル案件（[examples/sample](examples/sample)）のものです。

### ボタンを並べる

URL・フォルダ・Office のファイルを開いたり、自分で書いた JavaScript の関数を呼んだりできます。ボタンを枠でまとめたり、ほかのボタンで使う選択肢（`select` / `radio` / `checkbox`）を置いたりもできます。

<img src="docs/images/main.png" alt="メインページ" width="640">

```yaml
items:
  - open: docs # フォルダやファイルを開く
    label: 資料フォルダ
    icon: folder-open # アイコンは lucide の名前で選ぶ
  - group: 資料
    items:
      - excel: docs/仕様書.xlsx
        readonly: true
```

→ [ボタンを追加](https://kazunori0909.github.io/work-launcher/docs/items/)

### スクリプトを実行する

冒頭の画面は、Python のボタンを押したところです。出力は画面下のコンソールに流れ、終了コードも出ます。sh と bat を1つのボタンに書くと、Mac では sh、Windows では bat が動きます。

```yaml
items:
  - python: print("こんにちは、Python です")
    label: Python
  - sh: ls
    bat: dir /b
    label: ファイルの一覧
```

→ [ボタンを追加](https://kazunori0909.github.io/work-launcher/docs/items/) ・ [コンソールの色分け](https://kazunori0909.github.io/work-launcher/docs/console/)

### URL のパラメータを日本語で書く

`params` に書いた値は、自動で URL エンコードして付けます。日本語や改行を含む値も、そのまま書けます。チケットの起票画面を決まった書式で開くボタンにもでき、`${select:ID}` はページで選んだ値に置き換わります。

```yaml
items:
  - url: https://github.com/OWNER/REPO/issues/new
    label: 不具合を起票
    params:
      title: 【不具合】
      body: |
        接続先: ${select:target}
        再現手順:
```

→ [変数](https://kazunori0909.github.io/work-launcher/docs/variables/)

### git のリポジトリの表

案件で使うリポジトリを表にまとめ、ブランチと状態を一覧します。クローン・pull・ブランチの切り替え・フォルダやターミナルを開く操作は、ボタン1つでできます。「…」からは、変更を元に戻す・履歴を見るなどを選べます。

<img src="docs/images/git-menu.png" alt="git の表の「ほかの操作」" width="640">

<img src="docs/images/git-log.png" alt="リポジトリの履歴" width="640">

```yaml
items:
  - git: リポジトリ
    repos:
      - url: https://github.com/octocat/Hello-World.git
      - url: https://github.com/octocat/Spoon-Knife.git
        dir: spoon # クローンする先のフォルダ名
```

→ [git のリポジトリ](https://kazunori0909.github.io/work-launcher/docs/git/)

### Info ページ

PC の情報を1画面にまとめて表示し、テキストでコピーできます。問い合わせのときに環境を伝えたり、新しく来た人の PC の準備ができているかを確かめたりするのに使えます。

<img src="docs/images/info.png" alt="Info ページ（個人情報はマスクしています）" width="640">

```yaml
info:
  env: [PATH, JAVA_HOME]
  tools: [git, node, python] # 組み込みのツール。コマンドを書けば足せる
  registry: # Windows だけ表示する
    - HKLM\SYSTEM\CurrentControlSet\Control\FileSystem\LongPathsEnabled
```

→ [Info ページ](https://kazunori0909.github.io/work-launcher/docs/info/)

## インストール

[Releases](../../releases) のページから、使う環境に合ったファイルをダウンロードします。

| ファイル                                          | 対象                          |
| ------------------------------------------------- | ----------------------------- |
| `work-launcher-<ver>-win-x64-setup.exe`           | Windows（インストール版）     |
| `work-launcher-<ver>-win-x64-portable.exe`        | Windows（ポータブル版）       |
| `work-launcher-<ver>-mac-apple-silicon-arm64.dmg` | Mac（Apple Silicon: M1 以降） |
| `work-launcher-<ver>-mac-intel-x64.dmg`           | Mac（Intel）                  |
| `work-launcher-sample-<ver>.zip`                  | 試しに使えるサンプル案件      |

どちらの Mac かは「Apple メニュー > この Mac について」で確かめられます。「チップ: Apple M…」と出れば Apple Silicon、「プロセッサ: … Intel …」と出れば Intel です。

まず試すなら、サンプルの zip を展開して `sample/work.launcher` をダブルクリックしてください。ポータブル版の場合は、exe を `work.launcher` と同じフォルダに置いて exe を起動します。メニューの「ファイル > 案件を開く…」（Cmd+O / Ctrl+O）から選ぶこともできます。

アプリには署名がないので、初めて起動するときに OS が警告を出します。次の手順で開けます。

- Windows: 「Windows によって PC が保護されました」と出たら、「詳細情報」を押してから「実行」を押す
- macOS: 「“WorkLauncher”は開いていません」と出たら、「システム設定 > プライバシーとセキュリティ」を開いて下へスクロールし、WorkLauncher の「このまま開く」を押す（初回だけ）

ダウンロードしたファイルがこのリポジトリでビルドされたものかは、`SHA256SUMS.txt` と build provenance の attestation で確かめられます（→ [SECURITY.md](SECURITY.md#verifying-a-download)）。

```bash
gh attestation verify work-launcher-<ver>-win-x64-setup.exe -R kazunori0909/work-launcher
```

## セキュリティ

WorkLauncher は、個人やチームの中で使う前提で作っています。`config.local.yaml` は自分で書くものです。共有の `launcher/` の設定は、信頼できる人が書いたもの（たとえば、チームのリポジトリでレビューを通したもの）だけを使う想定です。

設定に書いたコマンドやスクリプトは、あなたの PC の上で何でも実行できます。そのため、WorkLauncher を使うときは、その案件の設定を信頼できるかどうかを先に考えてください。具体的には次のように動きます。

- コマンドのボタン（bat / sh / PowerShell / Python）は、押すとすぐに実行する
- `info.tools` の `command` は、Info タブを開いたときにシェルで実行する
- `open` は、プログラムを含めてどのファイルでも開ける
- `url` とリンクが開くのは、`openSchemes` に並べたスキームの URL だけ（既定は `http`・`https`・`mailto`）。`file` を足すと、手元や共有フォルダのファイルも開けるようになる

`scripts`（JavaScript）だけは、動かす前に案件フォルダごとに1回確認します。ただし一度許可すると、あとでファイルが変わっても聞き直しません。

知らない人から受け取ったファイルは使わないでください。`launcher/` の変更は、コードと同じようにレビューしてください。ほかの人も書き込める共有フォルダに置いた案件は、特に気をつけてください。

WorkLauncher が自分からインターネットに何かを送ることはありません。テレメトリも、アップデートの自動の確認もありません。ネットワークを使うのは、次の場合だけです。

- Info タブの右上のボタンで、新しいバージョンを確かめたとき・ダウンロードしたとき（GitHub）
- md / html の埋め込みに `https://` の画像があり、そのページを表示したとき
- リンクや `url` のボタンを押して、ブラウザで開いたとき
- git の表でクローン・pull をしたとき。`scm.git.fetch` を書いたときは、そのページを開いている間、決めた間隔で fetch する
- 自分で書いたコマンドやスクリプトがネットワークを使うとき

セキュリティの問題を見つけたときは、[SECURITY.md](SECURITY.md) の手順で報告してください。

## 開発

Node.js 26 が必要です。バージョンは `mise.toml` で [mise](https://mise.jdx.dev/) に固定しています。

```bash
npm install
npm run dev     # examples/sample を開く
npm test
npm run build
```

リリースの手順は [docs/release.md](docs/release.md) にあります。

## ライセンス

[MIT](LICENSE) ライセンスです。アプリに入っているライブラリのライセンスは、アプリの「ヘルプ > ライセンス」で一覧できます。
