# Phase 44 で確かめた挙動

## GitHub の Release

- `releases/latest` の配布物（assets）には `digest`（`sha256:<16進>`）が付く。0.6.0 のすべての配布物で確かめた（2026-12-04）
- 下書き・プレリリースは `releases/latest` に出ない

## macOS

- `net.fetch` で落として書いたファイルには `com.apple.quarantine` が付かない（`xattr` で確かめた）。
  そのため、`shell.openPath` で開いた dmg は Gatekeeper の確認なしにマウントされる
- `shell.openPath(<dmg>)` はマウントして Finder のウィンドウを開く。アプリは動いたまま
- 動いている WorkLauncher を dmg からドラッグで置き換えようとすると、Finder は「起動中のため置き換えられない」と断る。
  ウィンドウを全部閉じても、Mac ではアプリが動き続ける（`window-all-closed` で終えない）ので、⌘Q で終えるまで置き換えられない（2026-12-04）
- ad-hoc 署名のアプリを置き換えて起動すると、「work-launcher Safe Storage」のキーチェーンの確認（ログインのパスワード）が出ることがある。
  Chromium が Cookie の暗号化の鍵をキーチェーンに置き、鍵を作ったアプリの署名でしか読ませないため（ad-hoc 署名はビルドごとに変わる）。起動し直すと動いた（2026-12-04）
- ⌘Q で終えてからドラッグすると置き換えられ、0.6.0 として起動した（機能付きの 0.5.0 から。2026-12-04）

## Windows

- 確かめたのは Windows 11 Home（26200）で、0.5.0 としてビルドしたインストール版とポータブル版（2026-12-04）
- `shell.openPath(<setup.exe>)` のあとすぐに `app.quit()` しても、NSIS のインストーラーとはぶつからない。
  「閉じてください」の表示は出ず、入れ終えると 0.6.0 で起動した
- `net.fetch` で落として書いたファイルには `Zone.Identifier`（Mark of the Web）が付かない。
  そのため、署名の無いインストーラーでも SmartScreen や「発行元を確認できません」の警告なしで起動する（ブラウザで落としたときとは違う）。
  中身は digest で照らしている
- 落とした setup.exe（約 110 MB）は、入れ終えたあとも `%TEMP%\WorkLauncher-update\` に残る。次に落とすときに消える
