# Phase 47 タスク

## 1. core

- [x] `core/types.ts` を機能ごとの `types.ts` に分ける
- [x] core のファイルを機能のフォルダへ移す

## 2. main

- [x] main のファイルを機能のフォルダと `infra/` へ移す

## 3. renderer

- [x] `components/`・`hooks/`・`lib/` を `app/`・`features/`・`shared/` へ移す
- [x] `styles/` の CSS を機能のフォルダへ移す

## 4. 依存の向きの lint

- [x] core が electron・main・renderer を読んだら lint の誤りにする（画面が electron・main を読んでも誤り）

## 5. 参照の張り替え

- [x] `site/astro.config.mjs` の差し替え・`site/src` の import
- [x] `scripts/`・`vitest.config.ts`・`electron.vite.config.ts`
- [x] AGENTS.md のフォルダ構成、`docs/` とコードのコメントの中のパス
- [ ] アプリ・サイト（`npm run site:build`）・実機で動くことを確かめる

## 共通

- [ ] 個人情報チェック（追跡ファイルに実値が混入していないか）
