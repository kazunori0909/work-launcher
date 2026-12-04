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
- ⌘Q で終えてからドラッグすると置き換えられ、0.6.0 として起動した（機能付きの 0.5.0 から。2026-12-04）
