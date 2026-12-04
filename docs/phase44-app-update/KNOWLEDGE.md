# Phase 44 で確かめた挙動

## GitHub の Release

- `releases/latest` の配布物（assets）には `digest`（`sha256:<16進>`）が付く。0.6.0 のすべての配布物で確かめた（2026-12-04）
- 下書き・プレリリースは `releases/latest` に出ない

## macOS

- `net.fetch` で落として書いたファイルには `com.apple.quarantine` が付かない（`xattr` で確かめた）。
  そのため、`shell.openPath` で開いた dmg は Gatekeeper の確認なしにマウントされる
- `shell.openPath(<dmg>)` はマウントして Finder のウィンドウを開く。アプリは動いたまま
