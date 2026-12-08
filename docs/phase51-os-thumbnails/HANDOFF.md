# Phase 51 HANDOFF（Mac ⇄ Windows）

依頼と回答のやりとり（書き方は /handoff）。新しい依頼は末尾に足す。

## 2026-12-08 11:40 mac → win: ギャラリーの OS のサムネイルを Windows で確かめる

- 状態: 依頼中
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

（受けた側が書く）
