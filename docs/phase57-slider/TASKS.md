# Phase 57 タスク

- [x] 書き方とデザインを決める（PLAN.md の「検討すること」）
- [x] 設定の読み込み（`src/core/config/load/items.ts`）と型
- [x] 画面の部品（数値・select の表示、ラベル、幅、カーソルキー）
- [x] 値の直接入力（任意）
- [x] 値の参照・記憶・`change`・`reset`・`enabledWhen` を select と揃える
- [x] テスト（vitest）
- [x] 実機で確かめる（`/run-app`。driver に `press`・`fill` を足した）
- [x] Windows の実機で見た目とキー操作を確かめる
- [x] 入力欄つきのスライダーが同じ行のほかの項目より 4px 下がるのを直す（Windows で直し、Mac で確かめる）
- [ ] 入力欄の負の margin での直し方を Windows で確かめる
- [x] config.md・ヘルプ（日本語・英語）・examples/sample を直す

## 共通

- [x] 実機調査で判明した挙動・制約を KNOWLEDGE.md に記録

- [x] 個人情報チェック（追跡ファイルに実値が混入していないか）
