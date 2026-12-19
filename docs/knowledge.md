# 実機で確かめた挙動

**いまも当てはまる、実機・OS・外部ツールの挙動と制約。** 全文は読まず、見出しで検索して節だけ読む。

- 決定の理由は [design.md](design.md) に書く。ここには確かめた事実だけを書く
- 当てはまらなくなったら（ツールの更新など）、追記ではなく書き換えるか消す
- 実測値・手順の詳細は archive に残し、ここからはリンクで指す。各項目の末尾に
  `（由来: [Phase N](archive/phase<N>-<slug>/KNOWLEDGE.md)）` を付ける

## Electron

- コンテナの直下に何万もの要素を並べると、行を足す・消すたびに全体の配置を計算し直して止まる。数百個ずつの入れ物に分けると収まる（由来: [Phase 36](archive/phase36-console-bulk-output/KNOWLEDGE.md)）
- 末尾へ動かしながら行を足し続ける使い方では、`content-visibility: auto` はかえって止まりが長くなる（由来: [Phase 36](archive/phase36-console-bulk-output/KNOWLEDGE.md)）
- scroll イベントは、scrollTop を変えた後に遅れて届く。その間に行が増えたり消えたりすると、「末尾にいるか」の判定を誤る。
  上の行を消すと、ブラウザのスクロールアンカーが位置を保とうとする（`overflow-anchor: none` で止まる）（由来: [Phase 36](archive/phase36-console-bulk-output/KNOWLEDGE.md)）
- 自前のスキームで `<video>` を出すには、CSP の `media-src` が要る（無いと `default-src` で止まり、`Media load rejected by URL safety check` になる）。
  途中へのシークには、`registerSchemesAsPrivileged` の `stream: true` と、Range のヘッダーを `net.fetch` に渡すことが要る（由来: [Phase 43](archive/phase43-gallery/KNOWLEDGE.md)）
- `<img>` は EXIF の向きどおりに回して出し、`naturalWidth`・`naturalHeight` も回したあとの値を返す（由来: [Phase 43](archive/phase43-gallery/KNOWLEDGE.md)）
- フォルダに `fs.watchFile` を当てると、ファイルを足す・消すで更新日時が変わるので、Mac でも Windows でも気づける。
  同じ名前のまま中身だけ書き換えると、エディタの保存のしかたによっては気づけない（由来: [Phase 43](archive/phase43-gallery/KNOWLEDGE.md)）
- `Intl.Collator(undefined)` は OS の言語で比べる。日本語の Windows では、漢字が読みの順に近く並んだ（由来: [Phase 43](archive/phase43-gallery/KNOWLEDGE.md)）
- `nativeImage.createThumbnailFromPath` は OS で挙動が違う。Mac は中身を描けない種類でも Finder のアイコンを返し（失敗するのはファイルが無いときだけ）、いつも頼んだ大きさの正方形で、余りは透明。
  Windows は描けない種類で失敗する（PDF・docx・xlsx も作れないことが多い。pptx はファイルに入っている縮小画像を返す）。返る画像は比率を保った長方形。`app.getFileIcon` は Windows では最大 32×32（由来: [Phase 51](archive/phase51-os-thumbnails/KNOWLEDGE.md)）
- Chromium は m4a・aac・flac を再生できる。AAC のファイルは、元の音より 0.3〜0.4 秒長い長さを返す（エンコーダが前後に足す無音のぶん）（由来: [Phase 50](archive/phase50-pending-checks/KNOWLEDGE.md)）
- 同じ CSS でも、文字の行の高さは Mac 21px・Windows 18px と違う。数値の入力欄の高さは Mac 27px・Windows 28px（由来: [Phase 57](archive/phase57-slider/KNOWLEDGE.md)）
- Windows の Chromium では、数値の入力欄の上下ボタンはフォーカスがあるときだけ出る（Mac はマウスを乗せても出る）（由来: [Phase 57](archive/phase57-slider/KNOWLEDGE.md)）

## macOS

- `/usr/bin/ruby` はスタブではなく本物（2.6 系）。Mac では ruby の「未インストール」は出ない（由来: [Phase 28](archive/phase28-more-builtin-tools/KNOWLEDGE.md)）
- ログインシェルの PATH で Homebrew の bin が `/usr/bin` より後ろにあると、Homebrew で ruby を入れても
  `/usr/bin/ruby` が先に見つかる（ターミナルの `ruby --version` と同じ値）（由来: [Phase 28](archive/phase28-more-builtin-tools/KNOWLEDGE.md)）
- `rustup self uninstall -y` は、自分で作った `~/.zshenv`・`~/.profile` を空のまま残す。
  `~/.cargo/bin` がいまのシェルの PATH に無いと `rustup` が見つからないので、フルパスで呼ぶ（由来: [Phase 28](archive/phase28-more-builtin-tools/KNOWLEDGE.md)）
- Cursor のバンドル ID は会社名の入らない形（`com.todesktop.…`）。Spotlight で探すときは実物の Info.plist で確かめる（由来: [Phase 33](archive/phase33-editor-ai-tools/KNOWLEDGE.md)）
- Homebrew の `gemini-cli` は Homebrew の node に依存し、入れると node が上がる（消しても戻らない）（由来: [Phase 33](archive/phase33-editor-ai-tools/KNOWLEDGE.md)）
- VS Code の `code` は、コマンドパレットから入れるまで PATH に無い（Windows はインストーラーが既定で足す）（由来: [Phase 40](archive/phase40-git-repos/KNOWLEDGE.md)）
- `net.fetch` で落としたファイルには `com.apple.quarantine` が付かない。`shell.openPath` で開いた dmg は Gatekeeper の確認なしにマウントされる（由来: [Phase 44](archive/phase44-app-update/KNOWLEDGE.md)）
- 動いているアプリは、Finder のドラッグで置き換えられない（「起動中」で断られる）。ウィンドウを全部閉じてもアプリは終わらないので、⌘Q で終える（由来: [Phase 44](archive/phase44-app-update/KNOWLEDGE.md)）
- ad-hoc 署名のアプリを置き換えて起動すると、「work-launcher Safe Storage」のキーチェーンの確認が出ることがある。
  Chromium の Cookie の暗号化の鍵は、作ったアプリの署名でしか読めず、ad-hoc 署名はビルドごとに変わるため（由来: [Phase 44](archive/phase44-app-update/KNOWLEDGE.md)）
- `afconvert` は m4a・aac・flac を書き出せるが、mp3・ogg・opus は書き出せない。Electron の MediaRecorder も、書けるのは webm（opus）と mp4（aac）だけ（由来: [Phase 50](archive/phase50-pending-checks/KNOWLEDGE.md)）

## Windows

- アプリは起動したときの PATH を使い続ける。インストール後のツールは、エクスプローラーから起動し直せば見える
  （インストールより前に開いたシェルから起動すると見えない）（由来: [Phase 28](archive/phase28-more-builtin-tools/KNOWLEDGE.md)）
- winget のポータブルな php（`PHP.PHP.*`）は、アンインストール後も User PATH に winget が足した行が残る（由来: [Phase 28](archive/phase28-more-builtin-tools/KNOWLEDGE.md)）
- winget は rust のバージョンとして rustup 自身のバージョンを出す。rustc のバージョンは `Rustlang.Rust.MSVC` の行（由来: [Phase 28](archive/phase28-more-builtin-tools/KNOWLEDGE.md)）
- Claude のデスクトップ版は MSIX ではなく Squirrel のインストーラで、アンインストール情報（HKCU）に載る（由来: [Phase 33](archive/phase33-editor-ai-tools/KNOWLEDGE.md)）
- Antigravity のアンインストール情報の表示名は、末尾にバージョンが付く（`Antigravity 2.34.0`）。ほかのアプリは製品名か、` (User)` 付き（由来: [Phase 33](archive/phase33-editor-ai-tools/KNOWLEDGE.md)）
- Gemini CLI は winget に無い。npm の `@google/gemini-cli` で入れる（由来: [Phase 33](archive/phase33-editor-ai-tools/KNOWLEDGE.md)）
- PowerShell 5.1 のパイプで日本語を渡すと `???` に化ける。Git Bash から子プロセスに PATH を渡すと、変換で崩れる（由来: [Phase 28](archive/phase28-more-builtin-tools/KNOWLEDGE.md)）
- `taskkill /F` で止めたプロセスは、シグナルではなく終了コード 1 で終わる（由来: [Phase 36](archive/phase36-console-bulk-output/KNOWLEDGE.md)）
- cmd.exe の `for /l` と `echo` は遅く、10 万行で約 7.6 秒かかる（出力を捨てても）。表示の速さを測るときは、node などで出力を作るほうがよい（由来: [Phase 36](archive/phase36-console-bulk-output/KNOWLEDGE.md)）
- `spawn('cmd.exe', [], { detached: true, stdio: 'ignore' })` は、標準入力が NUL になり cmd がすぐ終わる（spawn は成功するのでエラーにもならない）。
  新しいウィンドウに残すには `cmd.exe /c start "<タイトル>" /d <フォルダ> cmd.exe` で開く（由来: [Phase 40](archive/phase40-git-repos/KNOWLEDGE.md)）
- `start` の引数を Node に引用符でくくらせると、`""` が `"\"\""` になり、タイトルが `\\` になる。`windowsVerbatimArguments: true` にして自分でくくる。
  タイトルを空（`""`）にすると、開いた cmd が「メモリ リソースが足りません」と出すので、名前を入れる（由来: [Phase 40](archive/phase40-git-repos/KNOWLEDGE.md)）
- cmd の「コマンドが見つからない」エラーは2行に分かれる。最後の1行だけでは何が無いのかわからない（由来: [Phase 40](archive/phase40-git-repos/KNOWLEDGE.md)）
- `net.fetch` で落としたファイルには Mark of the Web（`Zone.Identifier`）が付かない。署名の無い setup.exe でも SmartScreen の警告なしで起動する（由来: [Phase 44](archive/phase44-app-update/KNOWLEDGE.md)）
- `shell.openPath(<setup.exe>)` のすぐあとに `app.quit()` しても、NSIS のインストーラーとはぶつからない（由来: [Phase 44](archive/phase44-app-update/KNOWLEDGE.md)）
- `path.win32.resolve(base, '/x')` は、`base` のドライブの直下（`C:\x`）を指す（由来: [Phase 49](archive/phase49-split-large-files/KNOWLEDGE.md)）
- 配布の形の exe は、fuse の `enableNodeCliInspectArguments: false` のため Playwright の `_electron.launch` で起動できない。
  `--remote-debugging-port` を付けて起動し、`chromium.connectOverCDP` でつなぐ（由来: [Phase 49](archive/phase49-split-large-files/KNOWLEDGE.md)）
- 日本語のフォントでは `\`（U+005C）が `¥` の字形で描かれる。画面やヘルプでパスを見せると `¥` に見える（由来: [Phase 43](archive/phase43-gallery/KNOWLEDGE.md)）
- PowerShell 5.1 の `-Command` は、エラーで止まると終了コード 1 を返す。ワイルドカードが何にも当たらないのはエラーにならず、終了コード 0 で出力が空になる。
  どちらも Info では「未インストール」になる（由来: [Phase 50](archive/phase50-pending-checks/KNOWLEDGE.md)）

## electron-builder と配布

- GitHub の `releases/latest` の配布物には `digest`（`sha256:<16進>`）が付く。下書き・プレリリースは `releases/latest` に出ない（由来: [Phase 44](archive/phase44-app-update/KNOWLEDGE.md)）

## GitHub Actions

- リリースの公開で動く workflow は、タグの上で動く。そのため、Environment `github-pages` にはタグ `v*` の許可が要る
  （Pages を有効にしたときに自動で入るのは `main` だけ）（由来: [Phase 29](archive/phase29-github-pages/PLAN.md)）

## ビルドツール

- Rollup は、静的にも読み込むパッケージを `import()` しても別の塊にしない。あとから読ませたいものは、
  別のファイルに分けてそこを `import()` する（由来: [Phase 29](archive/phase29-github-pages/PLAN.md)）
- DOMPurify は DOM が要るので、ビルド時（Node）の描画では動かない（由来: [Phase 29](archive/phase29-github-pages/PLAN.md)）
- Lucide はアイコンの名前を変えることがある（例: `triangle-alert` → `triangle-exclamation-point`）。
  古い名前では何も出ないので、コードで使う名前は `lucide-react` の `icons` にあるかを確かめる（サイトのアイコンのテストで確かめている）（由来: [Phase 37](archive/phase37-display-items/PLAN.md)）
- git は日本語などのファイル名を、既定で引用符とエスケープ（`"\346..."`）つきで返す。
  スクリプトでファイル名を読むときは `git -c core.quotePath=false` を付ける（由来: [Phase 37](archive/phase37-display-items/PLAN.md)）
- `@typescript/typescript6` が連れてくる `@typescript/old` も `tsc` を持つので、`node_modules/.bin/tsc` が 6 と 7 のどちらを指すかは入れ方で変わる。
  7 は `node_modules/@typescript/native/bin/tsc` を直接呼ぶ。型チェックは 6 より時間が 1/4 ほど、メモリが半分以下（由来: [Phase 54](archive/phase54-typescript-7/KNOWLEDGE.md)）
