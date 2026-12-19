# Phase 57 HANDOFF（Mac ⇄ Windows）

依頼と回答のやりとり（書き方は /handoff）。新しい依頼は末尾に足す。

## 2026-12-19 18:30 mac → win: スライダーの見た目とキー操作の確認

- 状態: 完了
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

環境: Windows 11 Home（26300）、`f0f54bd` を `npm ci` → `npx electron-vite build` で確かめた。

1. スクリーンショット（slider-initial・slider-16）
   - 隠れ: 無い。16 にしても2桁がそのまま見え、増減ボタン（▲▼）と重ならない。
     増減ボタンはフォーカス中にだけ出る（Windows の Chromium の挙動）
   - 1つの項目の中の縦の位置: 揃っている。`getBoundingClientRect` の中心は
     並列数がラベル・つまみ・入力欄とも 569、品質・速さはラベル・つまみ・値とも 565
   - 気になった点: 3つが同じ行に並ぶと、並列数だけが 4px 下がる（入力欄の高さ 28px に引っ張られる。
     ほかの2つは高さ 18px）。見た目でもわずかに分かる。Windows に限った話ではなさそう
2. キー操作と値の受け渡しの出力

   ```
   'parallel=3 quality=0.75 speed=fast'
   ```

   期待どおり（`innerText` には同じ行が3回出た）。

3. 手で操作する代わりに、Playwright のマウスとキーで再現した（スクリプトはリポジトリに入れていない）
   - ドラッグ: 品質のつまみを動かしている途中（ボタンを離す前）から値の表示がついてくる（0.8 → 0.4 → 離して 0）。
     並列数も途中で入力欄が 4 → 9 になる
   - 入力欄の ↑↓ キー: ↑↑ で 9 → 11、↓ で 10。つまみもすぐ動く
   - 増減ボタンのクリック: ▲ で 10 → 11、▼▼ で 9。つまみもすぐ動く
   - 狭い幅（800・560・420px）: 項目が折り返して1行に1つになるだけで、欠けは無い。
     つまみの幅は 160px（品質は 240px）のままで、縮むところまでは届かなかった
     （420px でも項目の幅 310px が収まるため）

- 1 の 4px のずれは、ユーザーと相談して Windows 側で直した（下の「win → mac: スライダーの入力欄の縦のずれの修正の確認」）

## 2026-12-19 20:30 win → mac: スライダーの入力欄の縦のずれの修正の確認

- 状態: 回答済み
- 関連: 上の「mac → win: スライダーの見た目とキー操作の確認」の回答の 1

### 依頼

- 背景: 入力欄つきのスライダー（`input: true`）は、入力欄（文字より 10px 高い）の分だけ項目が高くなり、
  同じ行に並ぶほかのスライダーより 4px 下がっていた（`.items` は `align-items: flex-start`）。
  `src/renderer/src/features/page/items.css` に `.item-slider:has(.item-slider-input) { padding-block: 4px; }` を足し、
  項目の高さを 36px に揃えた。Windows では中心が 564・565・565 になり（四捨五入の差だけ）、見た目でも揃った
- 準備:

  ```bash
  git fetch && git switch phase57/slider && git pull
  npx electron-vite build
  ```

- やってほしいこと:
  1. Mac でも揃うか測る

     ```bash
     node .claude/skills/run-app/driver.mjs examples/sample <<'EOF'
     wait button.tab
     click button.tab:has-text("サンプル")
     wait .item-slider-input
     eval [...document.querySelectorAll('.item-slider')].map(s=>{const b=s.getBoundingClientRect();return 'h='+Math.round(b.height)+' :: '+[...s.querySelectorAll('span,input')].map(e=>{const r=e.getBoundingClientRect();return (e.className||e.type)+' mid='+Math.round(r.top+r.height/2)}).join(' | ')})
     eval document.querySelector('.item-slider').scrollIntoView()
     ss slider-fixed
     EOF
     ```

     期待: 3つとも `h=` が同じで、`mid=` の差が 1px 以内

  2. 問題が無ければ、上の節と合わせて両方の節を `完了` にする（TASKS.md の「Windows の実機で見た目とキー操作を確かめる」は、Windows で `npm run dev` を手で操作して確かめ、`[x]` にした）

- 返してほしいもの: 1 の出力の行とスクリーンショットの所見（Mac で直接 docs に移すなら回答は短くてよい）

### 回答

1. Mac では揃わなかった（`f0f54bd` の次の `9b744ba` でビルド）

   ```
   'h=35 :: item-select-label mid=588 | range mid=588 | item-slider-input mid=588',
   'h=39 :: item-select-label mid=591 | range mid=591 | item-slider-value mid=591',
   ```

   入力欄つきの方が今度は 3px 上がる。Mac は文字の行の高さが 21px（Windows は 18px）で、
   入力欄は 27px（Windows は 28px）。項目の余白を決めた px で減らす形では、片方の OS にしか合わない

2. 直し方を変えた: `padding-block: 4px` をやめ、入力欄に `margin-block: -5px` を付けて、
   文字より高い 10px を外へはみ出させた。項目の高さは文字の行で決まり、どの OS でも値を文字で出すものと揃う。
   Mac では3つとも `h=39`、`mid=591` で揃い、見た目でも揃った。Windows での確かめは下の依頼にした

## 2026-12-19 21:00 mac → win: スライダーの入力欄の縦のずれの直し方を変えたので確かめる

- 状態: 回答済み
- 関連: 上の「win → mac: スライダーの入力欄の縦のずれの修正の確認」の回答

### 依頼

- 背景: `padding-block: 4px` は Mac で 3px 逆にずれたので、入力欄に `margin-block: -5px` を付ける形に変えた
  （`src/renderer/src/features/page/items.css` の `.item-slider-input`）。Mac では揃った
- 準備:

  ```bash
  git fetch && git switch phase57/slider && git pull
  npx electron-vite build
  ```

- やってほしいこと:
  1. 前の依頼と同じコマンドで測る

     ```bash
     node .claude/skills/run-app/driver.mjs examples/sample <<'EOF'
     wait button.tab
     click button.tab:has-text("サンプル")
     wait .item-slider-input
     eval [...document.querySelectorAll('.item-slider')].map(s=>{const b=s.getBoundingClientRect();return 'h='+Math.round(b.height)+' :: '+[...s.querySelectorAll('span,input')].map(e=>{const r=e.getBoundingClientRect();return (e.className||e.type)+' mid='+Math.round(r.top+r.height/2)}).join(' | ')})
     eval document.querySelector('.item-slider').scrollIntoView()
     ss slider-fixed
     EOF
     ```

     期待: 3つとも `h=` が同じで、`mid=` の差が 1px 以内。入力欄の上下の枠が、上下の項目と重なって見えないか

- 返してほしいもの: 出力の行とスクリーンショットの所見

### 回答

`a7ad8f8` をビルドして測った。Windows でも揃っている。

```
'h=36 :: item-select-label mid=565 | range mid=565 | item-slider-input mid=565',
'h=36 :: item-select-label mid=565 | range mid=565 | item-slider-value mid=565',
'h=36 :: item-select-label mid=565 | range mid=565 | item-slider-value mid=565'
```

- 3つとも `h=36`・`mid=565`。前の直し方（`padding-block: 4px`）で残っていた四捨五入の 1px の差も無くなった
- 入力欄の枠の重なり: 無い。入力欄（上 550.6・下 578.6）は項目（上 546.4・下 582.8）の中に収まり、
  はみ出していない（項目の上下の余白 9px が、負の margin の 5px より大きいため）。
  下のボタンの行（上 590.8）とも 12px 空いている
- スクリーンショット（slider-fixed・入力欄にフォーカスしたもの）: ラベル・つまみ・値・入力欄の縦が揃って見える。
  フォーカスの枠と増減ボタンが出ても、上下の項目やグループの枠に触れない
