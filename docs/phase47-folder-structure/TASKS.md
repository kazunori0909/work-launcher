# Phase 47 タスク

## 1. core

- [ ] `core/types.ts` を機能ごとの `types.ts` に分ける
- [ ] core のファイルを機能のフォルダへ移す（`compareVersions` を1つにする）

## 2. main

- [ ] main のファイルを機能のフォルダと `infra/` へ移す

## 3. renderer

- [ ] `components/`・`hooks/`・`lib/` を `app/`・`features/`・`shared/` へ移す
- [ ] `styles/` の CSS を機能のフォルダへ移す

## 4. 依存の向きの lint

- [ ] core が electron・main・renderer を読んだら lint の誤りにする

## 5. 参照の張り替え

- [ ] `site/astro.config.mjs` の差し替え・`site/src` の import
- [ ] `scripts/`・`vitest.config.ts`・`electron.vite.config.ts`
- [ ] AGENTS.md のフォルダ構成、`docs/` とコードのコメントの中のパス
- [ ] アプリ・サイト（`npm run site:build`）・実機で動くことを確かめる

## 共通

- [ ] 個人情報チェック（追跡ファイルに実値が混入していないか）
