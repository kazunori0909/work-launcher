# Phase 54 タスク

- [x] 7.1.2 で型チェックが通るか・速さを確かめる（作業用のフォルダに入れて、依存は変えずに）
- [x] `typescript` を `@typescript/typescript6` の別名にし、`@typescript/native` に 7.1 を入れる
- [x] `typecheck:*` を `@typescript/native` の `tsc` で呼ぶ
- [x] lint・型チェック・テスト・ビルド（アプリ・サイト）を確かめる
- [x] `@astrojs/ts-content-mapper` で site の `.astro` を型チェックに入れる
- [x] 3本の typecheck のスクリプトをまとめるか決める（まとめない）
- [x] CI で型チェック・lint が通るか確かめる（Windows も）
- [x] VS Code で困らないか確かめる（組み込みの TS 6 で `contentMappers` は誤りにならない。TS 7 の拡張 native-preview は入れていない）
- [x] フェーズを閉じる前に、「並べる形をやめる」（PLAN.md）を docs/README.md の「次に扱う候補」に1行で移す

## 共通

- [x] 個人情報チェック（追跡ファイルに実値が混入していないか）
