# Phase 49 KNOWLEDGE

実機で確かめた挙動と制約（Windows の確認は HANDOFF.md の回答から）。

## Windows のパス

- `path.win32.resolve(base, '/x')` は、`base` のドライブの直下（`C:\x`）を指す。ポータブル版を D: に置けば `D:\x` になる
- `cwd`・`open`・`gallery`・git の `root`/`dir` は前からこの読み方で、Phase 48 で `image` も揃った。md・html の中の画像だけは `/` 始まりがランチャーのフォルダ起点

## 配布の形の exe を Playwright で動かす（Windows）

- fuse で `enableNodeCliInspectArguments: false` にしているので、`_electron.launch` では exe を起動できない（30 秒でタイムアウト）
- `--remote-debugging-port=9333` を付けて起動し、`chromium.connectOverCDP` でつなぐと操作できる

## そのほか

- Windows で `npm ci` 直後の1回目だけ、vitest が全ファイル `no tests` で失敗したことがある。その後は再現せず、原因は分からない
