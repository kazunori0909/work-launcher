# Phase 43 で確かめた挙動

## 独自スキーム（wl-file）で動画を出す（Electron 45・macOS）

- 画面の CSP に `media-src` が無いと、`default-src 'self'` で止まる。`<video>` は
  `MEDIA_ELEMENT_ERROR: Media load rejected by URL safety check` になる。`media-src wl-file:` を足して直った
- 途中へのシーク（Range）は、`registerSchemesAsPrivileged` に `stream: true` を付け、
  `net.fetch(file URL, { headers: request.headers })` で Range を渡すと効いた（webm で `currentTime` を動かして確かめた）
- タイルの `<video preload="metadata">` に `#t=0.1` を付けると、最初のコマが出る

## フォルダの見張り

- `fs.watchFile` をフォルダに当てると、中のファイルを足す・消すでフォルダの更新日時が変わり、読み直せた。
  同じ名前のまま中身だけ書き換えたときはフォルダの更新日時が変わらないことがある（エディタの保存のしかたによる）

## jpeg の EXIF の向き（Electron 45・macOS）

- `<img>` は EXIF の向きどおりに回して出す（CSS の `image-orientation` の既定が `from-image`）。
  `naturalWidth`・`naturalHeight` も回したあとの値を返す（400×300 に向き 6 を付けた jpeg で 300×400）

## Windows で確かめたこと（Windows 11、HANDOFF の回答）

- `C:\…`・`C:/…` の絶対パス、日本語・空白・全角かっこを含むフォルダ名とファイル名で、表示・拡大表示・justified の縦横比が Mac と同じに動く
- `galleryOpen` は `..\..\Windows\win.ini`・別のドライブ（`D:\x.png`）・ほかの絶対パスを開かない
- フォルダへの `fs.watchFile` は Windows でも効き、ファイルを足して2秒以内に並べ直した
- `Intl.Collator(undefined)` は OS の言語で比べる。日本語の Windows では漢字が読みの順（カイ・サン・シ・トウ）に近く並んだ
- 日本語のフォントでは `\`（U+005C）が `¥` の字形で描かれる。画面やヘルプでパスを見せると `¥` に見える（不具合ではない）
