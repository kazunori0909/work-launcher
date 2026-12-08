# Phase 51 HANDOFF（Mac ⇄ Windows）

依頼と回答のやりとり（書き方は /handoff）。新しい依頼は末尾に足す。

## 2026-12-08 11:40 mac → win: ギャラリーの OS のサムネイルを Windows で確かめる

- 状態: 回答済み
- 関連: PLAN.md「2026-12-08: OS の結果をそのまま、いつも出す」、KNOWLEDGE.md（Mac の挙動）

### 依頼

- 背景:
  - ギャラリーで画像・動画でないファイルに、`nativeImage.createThumbnailFromPath` で作った OS のサムネイルを出すようにした
    （`src/main/media/thumbnail.ts`。画面は `wl-file://thumb/…` を読む）
  - Mac では、中身を描けない種類でも失敗にならず Finder のアイコンが返り、画像はいつも頼んだ大きさの正方形（余りは透明）だった
  - Windows でも同じ前提で動くか（失敗かアイコンか・大きさ・透明・速さ）を確かめたい
- やってほしいこと:
  1. `git pull` して `phase51/os-thumbnails` を取り、`npm ci`
  2. 見本のファイルを用意する（スクラッチパッドなど、リポジトリの外のフォルダ `<dir>` に）。
     あれば次を置く: pdf・docx・xlsx・pptx・txt・md・csv・json・zip・mp3・知らない拡張子（例 `a.unknownext`）。
     Office が入っていなければ、docx などは無くてよい（その旨を書く）
  3. 下のスクリプトを `<scratch>/probe.cjs` に保存し、リポジトリのフォルダで
     `npx electron <scratch>/probe.cjs <dir> <out>` を流す（`<out>` は PNG を書き出す空のフォルダ）。
     VS Code のシェルでは `ELECTRON_RUN_AS_NODE` を外してから流す

     ```js
     const { app, nativeImage } = require('electron')
     const fs = require('fs'),
       path = require('path')
     app.whenReady().then(async () => {
       const [dir, out] = process.argv.slice(-2)
       const run = async (n, w, h) => {
         const t = performance.now()
         try {
           const img = await nativeImage.createThumbnailFromPath(path.join(dir, n), {
             width: w,
             height: h
           })
           fs.writeFileSync(path.join(out, `${n}-${w}x${h}.png`), img.toPNG())
           console.log(
             n,
             w,
             h,
             'OK',
             JSON.stringify(img.getSize()),
             (performance.now() - t).toFixed(0) + 'ms',
             img.isEmpty() ? 'EMPTY' : ''
           )
         } catch (e) {
           console.log(n, w, h, 'FAIL', (performance.now() - t).toFixed(0) + 'ms', e.message)
         }
       }
       for (const n of fs.readdirSync(dir)) await run(n, 256, 256)
       await run('nope.pdf', 64, 64) // 無いファイル
       const pdf = fs.readdirSync(dir).find((n) => n.endsWith('.pdf'))
       if (pdf) await run(pdf, 300, 100) // 正方形でない大きさ
       app.quit()
     })
     ```

  4. 書き出した PNG を見て、種類ごとに「中身の縮小画像」か「アイコン」か、余りが透明か、比率が保たれているかを見る
  5. run-app で `examples/sample` のギャラリーのページを開き、下の2つ（list と「files で選んだファイル」）で
     guide.pdf・README.md のサムネイルが出るかをスクリーンショットで見る（ライト・ダーク）
- 返してほしいもの:
  - 3 の出力（要る行だけ）
  - 種類ごとの見え方（縮小画像／アイコン／失敗）と、透明・比率・大きさが Mac と違うか
  - 5 で気になった見た目（ずれ・切れ・ぼやけ・遅さ）。直した方がよいと思うところがあれば案も

### 回答

環境: Windows 11 Home（26300）、Microsoft 365 の Office あり（Word・Excel・PowerPoint）、
.pdf の既定のアプリは PDF24。エクスプローラーの「常にアイコンを表示し、縮小版は表示しない」は切（`IconsOnly=0`）。

**要点: Windows は Mac と前提が違う。中身を描けない種類はアイコンにならず、失敗（例外）になる。**
見本 11 種類のうち、成功は pptx だけだった。

#### 3 の出力

見本は examples/sample の docs/・gallery/・sounds/ から写したもの（Office の3つは英字の名前に変えた）と、作った txt・csv・json・zip・unknownext。

```text
02-field.mp3 256 256 FAIL 341ms Failed to get thumbnail from local thumbnail cache reference
a.csv 256 256 FAIL 25ms Failed to get thumbnail from local thumbnail cache reference
a.json / a.txt / a.unknownext / a.zip / README.md   … 同じく FAIL（11〜16ms）
guide.pdf 256 256 FAIL 16ms Failed to get thumbnail from local thumbnail cache reference
manual.docx 256 256 FAIL 48ms Failed to get thumbnail from local thumbnail cache reference
spec.xlsx 256 256 FAIL 22ms Failed to get thumbnail from local thumbnail cache reference
slides.pptx 256 256 OK {"width":256,"height":192} 36ms
nope.pdf 64 64 FAIL 2ms Failed to create IShellItem from the given path
guide.pdf 300 100 FAIL 14ms Failed to get thumbnail from local thumbnail cache reference
```

- 2回目を流しても同じ（OS のキャッシュに入って成功に変わることはない）。速さは 2 回目で mp3 が 94ms、ほかは 10〜25ms
- 短縮名のパス（`ADMINI~1`）と長い名前のパスで違いはない

#### 種類ごとの見え方

| 種類                                    | Windows             | 理由（確かめたこと）                     |
| --------------------------------------- | ------------------- | ---------------------------------------- |
| pptx                                    | 縮小画像（256×192） | ファイルに同梱の docProps/thumbnail.jpeg |
| docx・xlsx                              | 失敗                | 同梱の thumbnail が無い（unzip で確認）  |
| pdf                                     | 失敗                | 提供元は登録済みだが作れない             |
| mp3                                     | 失敗                | ジャケット画像なし                       |
| txt・md・csv・json・zip・知らない拡張子 | 失敗                | 提供元なし                               |
| 無いファイル                            | 失敗（2ms）         | IShellItem を作れない                    |

- 大きさ: 成功した pptx は **正方形にならず 256×192**（長い辺を頼んだ大きさに合わせ、比率を保つ）。余りの透明は無い（PNG は不透明）。
  Mac の「いつも正方形・余りは透明」とは違う
- 300×100 を頼んだときの形は、pdf が失敗したので確かめられていない
- 見本の pptx の同梱画像は真っ白（中の画素が全部白）。OS はそれをそのまま返す
- Electron の不具合ではない: OS の `IShellItemImageFactory::GetImage` を PowerShell から呼んでも同じ結果
  （SIIGBF_THUMBNAILONLY でも、アイコンに切り替えてよいフラグ 0 でも、pptx 以外は `0x8004B200` = WTS_E_FAILEDEXTRACTION）
- 代わりの `app.getFileIcon(path, { size: 'large' })` は全部で成功する。ただし Windows では **最大 32×32**
  （normal・large とも 32×32。1回目 5〜150ms、同じ拡張子の2回目以降は 2ms）

#### 5 の見た目（run-app、ライト・ダーク）

- list・「files で選んだファイル」とも、guide.pdf・README.md は OS のサムネイルが出ず、画面の既定のファイルのアイコン（線の絵）になる。
  失敗時の表示に戻っているので、ずれ・切れ・崩れは無い。ダークでもタイルの地と線のアイコンは読める
- 画像（svg）のタイルはライト・ダークとも問題なし。遅さも感じない

#### 直した方がよいと思うところ（案）

1. KNOWLEDGE.md と `src/main/media/thumbnail.ts` のコメントの「Mac はアイコンを返す」に、
   「Windows は中身を描けない種類では失敗する（アイコンにならない）」を足す。PLAN の「いつも出す」は、Windows では多くの種類で既定のアイコンになる
2. Windows で失敗したら `app.getFileIcon(file, { size: 'large' })` に切り替えると、種類ごとのアイコン（PDF・Word など）は出せる。
   ただし 32px なので、タイルいっぱいに広げずに 32px のまま真ん中に置く必要がある（広げるとぼやける）。
   画面の既定のアイコンで足りるなら、このままでもよい
3. pptx の縮小画像は比率を保って長方形で返るので、画面が正方形を前提に置いているなら `object-fit: contain` などで揃うかを見ておく
   （今回の sample では pptx がギャラリーに無いので画面では確かめていない）
