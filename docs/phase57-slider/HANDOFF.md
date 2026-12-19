# Phase 57 HANDOFF（Mac ⇄ Windows）

依頼と回答のやりとり（書き方は /handoff）。新しい依頼は末尾に足す。

## 2026-12-19 18:30 mac → win: スライダーの見た目とキー操作の確認

- 状態: 依頼中
- 関連: PLAN.md の「スライダーの書き方とデザイン」「スライダーの幅」

### 依頼

- 背景: 新しい項目 `slider` を足した（仕様は docs/config.md の「スライダー（slider）」）。
  Mac では確かめた。Windows はつまみと数値の入力欄の増減ボタンの形が違うので、見た目と操作を確かめたい
- 準備:

  ```bash
  git fetch && git switch phase57/slider && git pull
  npm ci
  npx electron-vite build
  ```

- やってほしいこと:
  1. サンプル案件を開き、「サンプル」タブの「スライダー」グループのスクリーンショットを撮る（`/run-app`）

     ```bash
     node .claude/skills/run-app/driver.mjs examples/sample <<'EOF'
     wait button.tab
     click button.tab:has-text("サンプル")
     wait .item-slider-input
     eval document.querySelector('.item-slider').scrollIntoView()
     ss slider-initial
     fill .item-slider-input 16
     press Enter
     ss slider-16
     EOF
     ```

     見るところ: 「並列数」の入力欄で 16 の2桁が増減ボタンに隠れないか（Mac では隠れない幅にした）。
     ラベル・つまみ・値の縦の位置が揃っているか

  2. キー操作と値の受け渡し

     ```bash
     node .claude/skills/run-app/driver.mjs examples/sample <<'EOF'
     wait button.tab
     click button.tab:has-text("サンプル")
     wait .item-slider
     eval document.querySelectorAll('.item-slider input[type=range]')[0].focus()
     press ArrowRight
     press ArrowRight
     eval document.querySelectorAll('.item-slider input[type=range]')[1].focus()
     press ArrowLeft
     eval document.querySelectorAll('.item-slider input[type=range]')[2].focus()
     press End
     fill .item-slider-input 2.6
     press Tab
     click button:has-text("値を確認する")
     sleep 1500
     eval document.body.innerText.match(/parallel=\S+ quality=\S+ speed=\S+/g)
     EOF
     ```

     期待: `parallel=3 quality=0.75 speed=fast`（2.6 はいちばん近い刻みの 3 になる。品質は 0.8 から 0.05 下がる）

  3. 手で操作して確かめる（`npm run dev` か、ビルドしたアプリでサンプルを開く）
     - つまみをマウスでドラッグして離すと、値の表示がついてくるか
     - 入力欄の ↑ ↓ キーと増減ボタンで、つまみもすぐ動くか
     - ウィンドウを狭くしたとき、つまみだけが縮み、ラベル・値・入力欄が欠けないか

- 返してほしいもの: 1 のスクリーンショット2枚の所見（隠れ・ずれの有無）、2 の出力の行、3 で気になったこと

### 回答

（受けた側が書く）
