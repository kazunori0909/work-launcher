# Phase 43 HANDOFF（Mac ⇄ Windows）

依頼と回答のやりとり（書き方は /handoff）。新しい依頼は末尾に足す。

## 2026-12-03 22:10 mac → win: gallery を Windows の絶対パスと日本語のファイル名で確かめる

- 状態: 回答済み
- 関連: PLAN.md の「2026-12-03: gallery 項目の形と最初の範囲」、KNOWLEDGE.md

### 依頼

- 背景:
  - フォルダを書くと中の画像・動画を並べる `gallery` 項目を足した（仕様は `docs/config.md` の「ギャラリー（gallery）」）
  - パスは `open` と同じ規則（相対は `${workDir}` 起点、絶対パスは OS の絶対パス）。ランチャーのフォルダの外も表示する
  - ファイルは独自スキーム `wl-file://gallery/<番号>/<相対パス>` で配る（`src/main/links.ts` の `handleFileScheme`）。
    `..` でフォルダの外に出られないよう、`path.resolve` した結果がフォルダの中かを確かめている
  - フォルダの見張りは、フォルダに `fs.watchFile` を当て、更新日時の変化で読み直す（`src/main/project.ts` の `readGalleries`）
  - Mac では全部確かめた。Windows のドライブ文字・`\` 区切り・日本語と空白を含む名前・見張りは未確認
- やってほしいこと:
  1. ブランチを取ってビルドする

     ```powershell
     git fetch origin
     git switch phase43/gallery
     npm ci
     npx electron-vite build
     ```

  2. 案件の外に、日本語と空白を含むフォルダを作り、サンプルの画像を日本語の名前でコピーする

     ```powershell
     $g = 'C:\wl-gallery-test\画面 写真'
     New-Item -ItemType Directory -Force "$g\サブ フォルダ" | Out-Null
     Copy-Item examples\sample\gallery\01-mountain.svg "$g\山 の 絵.svg"
     Copy-Item examples\sample\gallery\02-sea.svg "$g\海.svg"
     Copy-Item examples\sample\gallery\03-tower.svg "$g\塔（縦長）.svg"
     Copy-Item examples\sample\gallery\icons\star.svg "$g\サブ フォルダ\星.svg"
     Copy-Item "examples\sample\docs\サンプル 仕様書.xlsx" "$g\仕様書.xlsx"
     ```

  3. サンプル案件をスクラッチパッドにコピーし（`launcher/config.local.yaml` は消す）、`launcher/config.yaml` の
     `pages:` の先頭に次のページを足す（一重引用符の中では `\` をそのまま書ける）

     ```yaml
     - id: wintest
       title: Windows
       items:
         - heading: 絶対パス（\ 区切り）・justified
         - gallery: 'C:\wl-gallery-test\画面 写真'
           layout: justified
           subfolders: true
           files: ['*.svg', '*.xlsx']
         - heading: 絶対パス（/ 区切り）・grid
         - gallery: C:/wl-gallery-test/画面 写真
         - heading: 環境変数を使う（無ければ空のフォルダの表示になる）
         - gallery: ${env:USERPROFILE}\Pictures
     ```

  4. run-app（`.claude/skills/run-app/`）で開いて確かめる。セレクタに日本語を使うなら、PowerShell 5.1 のパイプは化けるので
     Git Bash から流すか、`button.tab >> nth=0` のように番号で選ぶ

     ```text
     wait button.tab
     click button.tab >> nth=0
     sleep 2000
     ss win-gallery
     eval [...document.querySelectorAll('.item-gallery')].map(g => g.className + ' ' + g.querySelectorAll('.gallery-tile').length + ' ' + [...g.querySelectorAll('img')].filter(i => i.complete && i.naturalWidth === 0).length)
     eval [...document.querySelectorAll('.item-gallery.justified .gallery-tile')].map(t => t.textContent + ' ' + t.getAttribute('style'))
     click .item-gallery.justified .gallery-tile >> nth=0
     sleep 500
     ss win-lightbox
     eval document.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }))
     sleep 300
     text .lightbox-caption
     eval document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
     eval window.launcher.galleryOpen('wintest', [1], '..\\..\\Windows\\win.ini')
     eval window.launcher.galleryOpen('wintest', [1], 'D:\\x.png')
     quit
     sleep 1500
     ```

  5. 見張りを確かめる。アプリを開いたまま、別のシェルから `Copy-Item examples\sample\gallery\04-forest.svg "C:\wl-gallery-test\画面 写真\森.svg"` を実行し、
     数秒後にタイルの数が1つ増えるか（driver に `sleep 5000` と上の1つ目の `eval` を足して流す）
  6. 後片付け: `Remove-Item -Recurse -Force C:\wl-gallery-test`

- 返してほしいもの:
  - 手順4の `eval` の出力（各ギャラリーのタイルの数と、読めなかった画像の数。justified のタイルの `style`）
  - スクリーンショット2枚を見ての所見（並び・日本語のファイル名の表示・サブフォルダの見出し）。画像は commit しない
  - `galleryOpen` の2つが `{ error: … }` になったか（フォルダの外・別のドライブを開けないこと）
  - 手順5でタイルが増えたか（増えなければ、何秒待ったか）
  - `${env:USERPROFILE}\Pictures` が出たか、エラーになったか
  - 気づいた不具合（直さずに回答に書く）

### 回答

Windows 11 Home（26200）、`phase43/gallery` の bcfef1c をビルドして確かめた。手順は依頼どおり（driver は Git Bash から流した）。

- **手順4の `eval`**: 3つとも読めなかった画像は 0

  ```text
  'item-gallery justified 5 0'   ← \ 区切り。svg 4（サブ フォルダの星を含む）+ xlsx 1
  'item-gallery grid 3 0'        ← / 区切り。直下の svg 3（files の既定で xlsx は出ない）
  'item-gallery grid 0 0'        ← ${env:USERPROFILE}\Pictures
  ```

  justified のタイルの `style`（縦横比は正しい）

  ```text
  海.svg          flex-grow: 1.77778; flex-basis: calc(var(--gallery-size) * 1.7777777777777777); --tile-ratio: 1.7777777777777777;
  山 の 絵.svg    flex-grow: 1.33333; … --tile-ratio: 1.3333333333333333;
  仕様書.xlsx     flex-grow: 1; … --tile-ratio: 1;
  塔（縦長）.svg  flex-grow: 0.75; … --tile-ratio: 0.75;
  星.svg          flex-grow: 1; … --tile-ratio: 1;
  ```

- **スクリーンショットの所見**
  - 並びは 海 → 山 の 絵 → 仕様書 → 塔（縦長）。`Intl.Collator(undefined)` が OS の日本語のロケールで音読み順（カイ・サン・シ・トウ）に並べたと見える。Mac で OS の言語が違うと順が変わりうる
  - 日本語・空白・全角かっこのファイル名は、タイルの下にそのまま出る。xlsx はファイルのアイコンのタイル
  - サブフォルダは、フォルダのアイコンつきの見出し「サブ フォルダ」の下に星が1枚。見出しの位置・間隔は自然
  - ライトボックスは 海.svg（1 / 4）で開き、→ で 山 の 絵.svg（2 / 4）。xlsx は数に入らない。Escape で閉じた
- **`galleryOpen`**: 4つとも `{ error: 'リンクが正しくありません' }` で、開かなかった
  - `..\..\Windows\win.ini`・`D:\x.png`・`C:\Windows\win.ini`・`../../Windows/win.ini`
  - 依頼の文字列のまま流すと、Claude Code の Bash ツールを通す間に `\\` が `\` に潰れ、JS の構文エラーや
    `{ error: '見つかりません: C:\\wl-gallery-test\\画面 写真\\....Windowswin.ini' }`（`\` が消えて中のパスになった）になった。
    `String.fromCharCode(92)` で `\` を作って流し直した結果が上
- **手順5の見張り**: 22:58:08 に 森.svg をコピーし、22:58:10 の `eval` で 5,3,0 → 6,4,0 に増えた（2秒以内）
- **`${env:USERPROFILE}\Pictures`**: エラーにならず、「フォルダに表示できるファイルがありません。フォルダを開く」が出た。
  このフォルダは在るが、直下にファイルが無い（サブフォルダは見ないので空の表示で正しい）
- **気づいたこと**（直していない）
  - 見出しの `\` が `¥` で描かれる（`絶対パス（¥ 区切り）`）。日本語のフォントで U+005C が円記号の字形になる Windows の
    よくある挙動で、gallery の不具合ではない。ヘルプなどでパスを見せるときに `\` が `¥` に見えることがある
  - 後片付けの `C:\wl-gallery-test` の削除は、こちらの環境の安全チェックで止まったので、ユーザーに消してもらう
