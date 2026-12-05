# Phase 47: フォルダ構成の見直し

## 課題

- `src/core/` の直下に約 40 ファイル（テストを入れて約 80）、`src/main/` に約 30 ファイルが並び、どれが同じ機能か分かりにくい
- 型が `core/types.ts`（約 330 行）に集まり、約 70 ファイルがここを読む
- 画面は `components/`・`hooks/`・`lib/`・`styles/` と種類で分かれていて、1つの機能を直すのに4つのフォルダを行き来する

## 方針

- プロセスの区切り（core / main / preload / renderer）はそのままにし、その中を機能ごとのフォルダに分ける。3つの層で機能の名前を揃える
- 役の分け方: core は純粋なロジックと型（Model）、main は OS・ファイル・プロセス、画面の hook は状態と操作を返す（ViewModel）、コンポーネントは表示（View）
- 画面の hook・CSS・テストは、使う機能のフォルダに置く
- 再 export するだけの `index.ts`（barrel）は作らない。中身のある `index.ts`（`load/index.ts` など）は残す
- import は相対パスのままにする。`@core` などの別名は足さない
- 依存の向きは lint で見張る（core は electron・main・renderer を読まない）
- `git mv` で移し、履歴を追えるようにする。どのコミットでもテスト・型チェック・lint が通る状態を保つ

### 機能の分け方

| 機能    | core                                           | main                                            | renderer/features     |
| ------- | ---------------------------------------------- | ----------------------------------------------- | --------------------- |
| shared  | paths                                          | —                                               | (renderer/shared)     |
| ipc     | ipc→contract, ipcArgs→args                     | ipc                                             | —                     |
| config  | load/, merge, variables, expand, localTemplate | project, trust                                  | —                     |
| page    | items, itemState, pages                        | actions, itemState, selections, remembered      | PageView ほか         |
| run     | runner, outputBatch                            | runs                                            | —                     |
| script  | scripts, ctxCalls                              | scriptCall, scriptHost, events                  | —                     |
| open    | schemes, office                                | open, links                                     | —                     |
| embed   | markdown→links, alert                          | —                                               | embed, Alert          |
| console | console, consoleEntries, consoleLog            | —                                               | Console               |
| git     | git, gitGraph                                  | git                                             | GitTable ほか         |
| info    | info, builtinTools                             | info, toolVersion                               | InfoPage              |
| media   | gallery, imageSize, sound                      | —                                               | Gallery, Sounds ほか  |
| update  | update, changelog                              | update                                          | UpdateBar             |
| app     | recent, openTarget, theme                      | windows, session, lang, theme, recent, licenses | App, StartScreen ほか |

- `i18n/` はいまのまま。main の `jsonStore`・`shellPath`・`exec`・`watch` は `main/infra/` に置く
- `core/types.ts` は、型を使う機能のフォルダの `types.ts` に分ける（Item・Page → page、Gallery → media、Info → info、Scm → git、Project など → config）
- 画面: `app/`（App・StartScreen・切り替え類・Diagnostics）、`features/<機能>/`、`shared/`（`ui/` に Icon・Tooltip・ConfirmDialog・MenuSwitch、直下に useDismiss・icons・confirm・overlay・highlight）、`help/`。
  入口の `main.tsx` は `index.html` が読むので直下に残す
- CSS は機能のフォルダへ移し、読み込みは `styles/index.css` に1か所で並べたままにする（後勝ちの順を変えないため）。
  `styles/` には base.css・index.css と、ヘルプと md で共用する code.css を残す

## 決定事項ログ

### 2026-12-06: 案A（プロセスの中を機能ごとに分ける）にする

- プロセスの区切りを上に残し、その中を機能のフォルダに分ける。厳密な MVVM（ViewModel のクラスと双方向のバインド）は React ではいまは主流でないので、hook を ViewModel として扱う。新しい状態管理のライブラリは入れない
- 採らなかった案: 機能ごとにプロセスをまたいで置く（`features/git/{core,main,renderer}/`）。electron-vite の入口と tsconfig（node 用・web 用）がプロセス単位に分かれていて設定が複雑になるうえ、core を Electron から切り離すことをフォルダで守れなくなる

### 2026-12-06: 前回の案から分類を直す

- `markdown.ts` は media ではなく `embed/` に入れる（中身は埋め込みのリンク・画像の解決）。md の `> [!NOTE]` を扱う `alert.ts` も `embed/` に入れる
- items は `page/` にする。画面の PageView と名前を揃えるため
- `script/` を `run/` から分ける。コマンドの実行と scripts.js の呼び出しは、別の仕組みのため
- `update.ts` と `changelog.ts` を `update/` に入れる。両方にある `compareVersions` は1つにしない（下の 2026-12-07 の決定）
- `@core` の別名は足さない。`scripts/check-tools.mjs` などが core を直接読み込んでいて、別名を足すとそちらの解決まで設定することになるため

### 2026-12-07: `compareVersions` の写しは残す

- `changelog.ts` は `scripts/release-notes.mjs` から Node が型を外して直接読むため、拡張子の無い相対の import が書けない。
  changelog の方は `x.y.z` だけを比べれば足りるので、写しのままにする
- 採らなかった案: release-notes.mjs を vite の `runnerImport` で読む形にする（リリースのワークフローの依存が増える）

### 2026-12-07: core のファイル名から、フォルダと重なる部分を外す

- `console/consoleEntries.ts` → `console/entries.ts`、`git/gitGraph.ts` → `git/graph.ts`、`ipc/ipcArgs.ts` → `ipc/args.ts` のように、
  フォルダ名と重なる前置きを外す。`console.ts` は `console/rules.ts`、`ipc.ts` は `ipc/contract.ts`、`markdown.ts` は `embed/links.ts`

### 2026-12-07: 依存の向きは ESLint の no-restricted-imports で見張る

- core は electron・main・preload・renderer を、画面は electron・main を読めないようにする。標準のルールで書けるので、依存は足さない
- `features/` どうしの依存は縛らない。page は項目を描くため、embed・media・git・console をまとめて使う。縛る規則を作るより、page を組み立て役として認める方が素直
- 採らなかった案: dependency-cruiser・eslint-plugin-boundaries（いまの規則なら標準のルールで足りる）
