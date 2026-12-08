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

## Windows の `nativeImage.createThumbnailFromPath`（Windows 11・Microsoft 365 あり）

- Mac と違い、中身を描けない種類はアイコンにならず失敗する（`Failed to get thumbnail from local thumbnail cache reference`）。
  無いファイルは `Failed to create IShellItem from the given path`
- 見本 11 種類で作れたのは pptx だけ（ファイルに入っている `docProps/thumbnail.jpeg` を返す）。
  docx・xlsx（縮小画像が入っていない）・pdf（PDF24 が既定のアプリの PC）・mp3（ジャケット画像なし）・txt・md・csv・json・zip・知らない拡張子は失敗した。
  2回目でも変わらない。OS の `IShellItemImageFactory::GetImage` を直接呼んでも同じ（`0x8004B200` WTS_E_FAILEDEXTRACTION）なので、Electron の不具合ではない
- 返る画像は正方形にならず、比率を保って長い辺を頼んだ大きさに合わせる（256×256 を頼んで pptx は 256×192）。余りの透明は無い
- 速さ: 失敗も成功も 10〜50ms（mp3 の1つ目だけ約 0.3 秒）
- `app.getFileIcon(path, { size: 'large' })` は全部で作れるが、Windows では最大 32×32
