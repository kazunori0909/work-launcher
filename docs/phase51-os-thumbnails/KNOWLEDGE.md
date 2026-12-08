# Phase 51 で確かめた挙動

## macOS の `nativeImage.createThumbnailFromPath`（Electron 45・macOS 26）

- 中身の縮小画像が出る: PDF・docx・rtf・txt・md・csv・js・json・icns
- 中身を描けない種類でも失敗にはならず、Finder と同じアイコンが返る: zip（ZIP と書いたアイコン）・aiff（音符）・
  知らない拡張子（白紙のアイコン）。縮小画像かアイコンかは、返り値からは見分けられない
- 失敗になるのは、ファイルが無いとき（`unable to retrieve thumbnail preview image for the given path`）
- 返る画像はいつも頼んだ大きさ（256×256 なら 256×256、300×100 なら 300×100）。中身は比率を保って中央に置かれ、
  余りは透明になる。そのため返り値の大きさからは元の縦横比が分からない
- 速さ: 1つ目の docx は約1.5秒、txt・csv・aiff は約0.3〜0.4秒、PDF は約0.1秒、そのほかは数十 ms。
  2回目からは速い（同じ中身の PDF 30 個を並べて作って約20ms）
