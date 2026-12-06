# Phase 49 HANDOFF（Mac ⇄ Windows）

依頼と回答のやりとり（書き方は /handoff）。新しい依頼は末尾に足す。

## 2026-12-06 22:30 mac → win: v0.9.0 からの変更で、Windows の動作が変わっていないか

- 状態: 完了
- 関連: docs/archive/phase46〜48 の PLAN.md、このフォルダの PLAN.md の「分け方」

### 依頼

- 背景: v0.9.0 のあと、次の変更を入れた。Mac ではテスト・実機・体験ページで確かめたが、Windows ではまだ何も見ていない。
  とくに Phase 47 で core・main・画面のほぼ全部のファイルを移したので、アプリ全体を一通り見たい
  - Phase 46: gallery の見出しのフォルダ名でフォルダを開く／ヘルプの書き方の例の items をビルドで YAML から作る／
    ボタンの種類の判定をまとめる／変数の置き換えを `core/expand.ts` にまとめる
  - Phase 47: core・main・画面を機能ごとのフォルダに分ける（動作は変えない）
  - Phase 48: `image` でランチャーのフォルダの外の画像を出す。パスは他のパスの項目と同じ読み方
    （相対は `${launcherDir}` 起点、`C:\` などの絶対パスはそのまま、`${workDir}` などの変数も置き換える）
  - Phase 49: `info.ts`・`GitTable`・体験ページの `TryLauncher` を分ける（動作は変えない）
- やってほしいこと:
  1. 用意: `git fetch && git switch phase49/split-large-files && git pull` のあと `npm ci`
  2. `npm run lint`・`npm run typecheck`・`npx vitest run` が通るか
  3. `npm run build:unpack` が通るか。できたら `dist/win-unpacked` の exe を起動し、スタート画面・ヘルプ・ライセンスの一覧が出るか
  4. `npx electron-vite build` のあと、`/run-app` で `examples/sample` を開き、タブごとに見る
     - メイン・サンプル: bat・PowerShell・python の実行とコンソールの出力・止める、select を変えたときの変数の置き換え、
       確認のダイアログ、md・html の埋め込みとアラート、url・open・Office のボタン（どれか1つ開けばよい）
     - ギャラリー・サウンド: サムネイル・動画・音声の再生、見出しのフォルダ名でエクスプローラーが開くか
     - git: 状態・ブランチの一覧・「…」メニュー・履歴。別のタブへ移って戻ると、一度「確認中」になってから状態が出るか
     - Info: OS（バージョン・ビルド）・言語（システムロケールと cp）・CPU・メモリの内訳・GPU（NVIDIA なら両方の表記）・
       ドライブ（ネットワークドライブを含む）・レジストリ・ツール（steam・epic を含む）・「テキストでコピー」の中身
     - ヘルプ: 書き方の例の画面が出るか（日本語・英語の両方）
     - そのほか: 言語とテーマの切り替え、ウィンドウを閉じる（beforeClose）
  5. Phase 48 の `image`: `examples/sample` をスクラッチパッドにコピーし、ページに次の3つを足して出るか見る。
     画像のファイルを上書きしたら出し直されるかも見る
     - ランチャーのフォルダの外の画像を `C:\` から始まる絶対パスで
     - `${workDir}` から始まるパスで
     - `/` から始まるパス（Windows では何を指すか。エラーの出方も）
  6. 違いが疑わしいところは、`git switch --detach v0.9.0` で同じ画面を見て比べる（Phase 48 の `image` のパスの読み方は、わざと変えている）
- 返してほしいもの: 2・3 の結果、4・5 の項目ごとの「問題なし」か違い、気づいたこと。
  スクリーンショットは貼らず、違いだけを文で。コンピュータ名・ユーザー名・IP・パスのユーザー名は伏せ字にする

### 回答

環境: Windows 11 Home 26H2（26300）・Node 26.13.1・PowerShell 7.7・Python 3.14。
v0.9.0 と比べて、意図していない違いは見つからなかった。

**2. lint・typecheck・vitest**: すべて通った（vitest は 476 passed・4 skipped）。

- ただし `npm ci` 直後の1回目だけ、vitest が 42 ファイルすべて失敗（`Tests no tests`）した。
  そのあと5回（キャッシュの `node_modules/.vite` を消した回を含む）は再現しない。原因は分からない

**3. build:unpack**: 通った。`dist/win-unpacked/WorkLauncher.exe` で、スタート画面・ヘルプ・ライセンスの一覧
（MIT の本文と、使っているライブラリ4つ）が出た。

- fuse で `enableNodeCliInspectArguments: false` にしているので、Playwright の `_electron.launch` では
  exe を起動できない（30 秒でタイムアウト）。`--remote-debugging-port=9333` を付けて起動し、
  `chromium.connectOverCDP` でつなぐと操作できた

**4. examples/sample のタブごと**:

- メイン・サンプル: 問題なし
  - bat・PowerShell・python: 実行でき、コンソールに出た。日本語も化けない
  - 長い処理: 確認のダイアログが出た（キャンセルが選ばれた状態）。OK で始まり、止めると「停止しました」になった
  - select: 地域を大阪にすると `deploy.bat --region=osaka --target=dev --mode=debug` に置き換わった
  - 「数える」の間は全部のボタンが押せなくなり、終わると戻った
  - 「資料フォルダ」（open）と「実行してから開く」でエクスプローラーが開いた。Office と url は開いていない
  - 「失敗する」でエラーの数が 2 になる（`ERROR:` の行と終了の行）。v0.9.0 も同じ
- md・html の埋め込みとアラート: sample には無いので、コピーに足して確かめた。問題なし
  （md のファイル・md のアラート・html・`warning`・`tip` の項目）
- ギャラリー: 問題なし。サムネイル 22 枚がすべて読めた。拡大表示も出た。
  見出しのフォルダ名でエクスプローラーが開いた
  - sample に動画が無いので、webm を1つ作ってコピーで確かめた。サムネイルが出て、拡大表示で再生された
- サウンド: 問題なし。再生すると時刻が進み、終わると 0 に戻った。見出しのフォルダ名でエクスプローラーが開いた
- git: 問題なし
  - 状態は2つとも「最新」。ブランチの一覧・「…」メニュー（元に戻す・履歴・GitHub・VS Code）・履歴のグラフが出た
  - 別のタブへ移って戻ると、「確かめています…」が出て、約 0.1 秒後に「最新」になった
  - ブランチの一覧に Hello-World は master だけが出る。v0.9.0 も同じ
- Info: 問題なし。「テキストでコピー」の中身は、v0.9.0 と比べてメモリの使用中の値だけが違った
  - OS: `Microsoft Windows 11 Home 26H2 (26300.xxxx) x64`
  - 言語: `表示 ja・地域 ja-JP・システム ja-JP（cp932）`
  - メモリ: `8 GB × 2・DDR4-2667・スロット 2/4`
  - GPU: NVIDIA は `Ver. 572.16 / 32.0.15.7216` と両方の表記で出た。Intel も出た
  - ツール: steam は `1794536281`（Steam のクライアントのバージョンは数字の形）。epic は config.local.yaml の `echo 9.9.0`。
    php は「未インストール」（PATH に入っているフォルダが消えていて、実際に入っていない）
  - ドライブ: C: と G: が出た。G: は「取得できません」（容量が 0 のドライブ。`net use` には無い）。
    ネットワークドライブはこの PC に無いので、確かめていない
  - レジストリ: 3つとも値が出た
- ヘルプ: 問題なし。書き方の例は日本語・英語とも同じ数が出た（ボタンを追加 7・選択肢 3・レイアウトと装飾 7 など）。
  例の中のエラーは「エラーが出たとき」のわざと出すエラーだけ
- そのほか: 問題なし
  - 言語を English にすると、すべてのウィンドウが読み直され、タブ名とヘルプが英語になった
  - テーマはダーク・ライトに切り替わった
  - ウィンドウを閉じる: beforeClose（1.5 秒待つ関数をコピーに足した）が終わってから閉じた

**5. image**（examples/sample のコピーで）:

| 書き方                                 | いま                | v0.9.0         |
| -------------------------------------- | ------------------- | -------------- |
| `C:\…\outside\abs.svg`（フォルダの外） | 出る                | エラー         |
| `${workDir}/wd.svg`                    | 出る                | エラー         |
| `/slash-test.svg`                      | `C:\slash-test.svg` | ランチャー起点 |
| `/no-such.svg`（無いファイル）         | エラー              | エラー         |

- 上書きすると、上の2つとも数秒で出し直された
- `/` 始まりは、いまのドライブ（このときは C:）の直下を指す。Windows では、アプリを起動したフォルダのドライブによって
  指す先が変わる（ポータブル版を D: に置くと `D:\…` になるはず。確かめてはいない）。Phase 48 の決定どおりだが、
  Windows での指す先がドライブで変わることは、changelog の breaking かヘルプに書いた方がよいかもしれない
- 無いときのエラーは `画像を読み込めません: /no-such.svg`（書いたままのパスが出る）

**6. v0.9.0 との比較**: 上の Info・エラーの数・ブランチの一覧・image を v0.9.0 で同じように見た。
違いは image のパスの読み方だけだった。

## 2026-12-06 23:08 mac → win: `/` 始まりのパスの警告が Windows で出るか

- 状態: 回答済み
- 関連: PLAN.md の「2026-12-06: Windows の `/` 始まりのパスは、読み方を変えずに警告を出す」、前の依頼の回答の 5

### 依頼

- 背景: 前の回答を受けて、Windows で `/` か `\` 1つで始まるパスを書くと、「設定の問題」に警告を出すようにした（読み方は変えない）。
  対象はパスを書く欄すべて（`cwd`・`style`・`scripts`・`include`・`scm.root`・種類キーの値・git の `dir`）。
  `\\server\share` の UNC と、`${workDir}/…` のような変数で始まるものには出さない。Mac では警告が出ないので、まだ見ていない
- やってほしいこと:
  1. `git pull` のあと、`npm run lint`・`npm run typecheck`・`npx vitest run` が通るか
  2. `npx electron-vite build` のあと、`examples/sample` をスクラッチパッドにコピーし、次を書いて `/run-app` で開く
     - `config.yaml` の最上位に `cwd: /work-test`
     - ページの項目に `- open: /docs/a.pdf`・`- image: \img\a.png`・`- image: ${workDir}/a.png`・`- open: \\server\share`（UNC。開かなくてよい）
     - git の項目の repo に `dir: /repo-test`
  3. 「設定の問題」を開き、警告の数と文言を見る。期待は `/work-test`・`/docs/a.pdf`・`\img\a.png`・`/repo-test` の4件で、
     `${workDir}/a.png` と UNC には出ない
  4. ヘルプの「設定ファイルの編集」→「パスの書き方」の節と、「エラーが出たとき」→「設定の問題」の1行が、日本語・英語で崩れずに出るか
- 返してほしいもの: 1 の結果、3 の警告の一覧（文言はそのまま）、4 で気になったところ。パスのユーザー名は伏せ字にする

### 回答

期待どおりだった。警告は4件で、`${workDir}/a.png` と UNC には出ない。

**1. lint・typecheck・vitest**: すべて通った（vitest は 477 passed・4 skipped）。

**3. 「設定の問題」の警告**（文言はそのまま）:

```text
launcher/config.yaml
最上位: cwd の /work-test は、いまのドライブの直下を指します。相対パスにするなら、先頭の / を外すか ./ にしてください
launcher/pages/warn.yaml
項目 open: open の /docs/a.pdf は、いまのドライブの直下を指します。相対パスにするなら、先頭の / を外すか ./ にしてください
launcher/pages/warn.yaml
項目 image: image の \img\a.png は、いまのドライブの直下を指します。相対パスにするなら、先頭の / を外すか ./ にしてください
launcher/pages/sample-git.yaml
項目 git: dir の /repo-test は、いまのドライブの直下を指します。相対パスにするなら、先頭の / を外すか ./ にしてください
```

- このほかに `ギャラリーのフォルダがありません: gallery` などが7件出た。最上位の `cwd: /work-test` で
  `${workDir}` が `C:\work-test` になったためで、警告の変更とは関係ない
- 1回目は UNC にも `open の \server\share は、…` と警告が出た。Claude Code の Bash ツールから書いたので
  `\\` が `\` に潰れ、YAML が `\server\share` になっていたのが原因だった（run-app の注意書きと同じ）。
  `\\server\share` と書き直すと警告は出なかった
- `\img\a.png` の文言も「先頭の / を外すか」になる。`\` で始まるときは `\` と書いた方が分かりやすいかもしれない

**4. ヘルプ**: 日本語・英語とも崩れずに出た。気になったのは次の2つ

- 「パスの書き方」の表の左の列は、等幅でない日本語の書体で描くので、`\` が `¥` に見える
  （`C:¥share¥spec.xlsx・¥¥server¥share`）。英語の画面でも同じ。`<code>` にすると `\` のまま出る
  （下のメモの中の `\` は `<code>` なので `\` に見える）
- 「エラーが出たとき」に足した行は、ウィンドウの幅（約 1180px）で「パスの書 / き方」と語の途中で折り返す
