# Phase 43 タスク

## 設定の読み込み（core）

- [x] `gallery` 項目の型と読み込み（`items.ts`）。キーの確かめ・既定値・誤りの指摘
- [x] パスの解決（相対は `${workDir}`、絶対はそのまま）と変数の置き換え
- [x] フォルダの一覧を作る処理（拡張子・`files`・`sort`・`subfolders`）を Electron 非依存で書き、テストする

## メイン

- [x] 一覧は md と同じく `ProjectView` に載せる。IPC は OS で開く `galleryOpen` だけ
- [x] 独自スキームで、`gallery` のフォルダの中のファイルを返す（フォルダの外・`..` は返さない）
- [x] フォルダを見張り、変わったら画面に知らせる

## 画面

- [x] `grid` と `masonry` の並べ方（`size`・`aspect`・`caption`）
- [x] `subfolders: true` のサブフォルダの見出し
- [x] `justified` の並べ方（画像の大きさをメインで読む・読めないものは画面で測る）
- [x] jpeg の EXIF の向き（90°・270°）を見て、幅と高さを入れ替える
- [x] 動画のタイル（最初のコマと ▶）と、拡大しての再生
- [x] 拡大表示の ← → で前後に送る
- [x] 画像・動画でないファイルはアイコンで出し、押すと OS で開く
- [x] 読めないフォルダ・空のフォルダの表示

## 文書

- [x] `docs/config.md` に gallery を書く
- [x] ヘルプ（日本語・英語）。早見表には image と同じく載せない
- [x] 文言の英語（`en.ts`）
- [x] `examples/sample/` にギャラリーのページを足す
- [x] `.github/changelog.yaml` に足す

## 確かめ

- [x] 実機（run-app）で grid・masonry・動画・前後送り・フォルダの追加と削除を確かめる
- [x] Windows で絶対パス（`C:\…`）と日本語のファイル名を確かめる（`/handoff`）

## 共通

- [x] 個人情報チェック（追跡ファイルに実値が混入していないか）
- [x] 実機調査で判明した挙動・制約を KNOWLEDGE.md に記録
