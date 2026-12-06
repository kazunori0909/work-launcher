# Phase 49: 大きいファイルを分ける

## 課題

- Phase 47 でフォルダは機能ごとに分けたが、1ファイル・1関数が大きいものが残っている
  - `src/core/info/info.ts`（約590行）: OS の出力を読む処理と、画面の文言を作る処理が1ファイルにある
  - `src/renderer/src/features/git/GitTable.tsx`（約490行）: 1関数に状態とデータの取得が詰まっている
  - `site/src/components/TryLauncher.tsx`（約830行）: 体験ページの `Demo` が1関数で大きい
- どれも動作の問題はなく、読みにくさの問題

## 方針

- 動作を変えない分割だけにする（機能の追加・挙動の変更は入れない）
- `info.ts` は、OS の出力を読む処理と画面の文言を作る処理に分ける
- `GitTable`・`Demo` は、状態とデータの取得をフック（`use*.ts`）やファイルに出す
- 既存のテストが通ることで、動作が変わっていないことを確かめる。画面は実機・体験ページで見る

## 分け方

- `core/info/`: `types.ts`（値の形）・`parse.ts`（Mac と共通の読み取り）・`windows.ts`（PowerShell・レジストリ）・`labels.ts`（文言）。
  テストは Mac・Windows・文言が1つの describe に混ざっているので、`info.test.ts` のまま import だけ直す
- `features/git/`: `useGitRepos.ts`（状態の取得・操作）と `PopupMenu.tsx` を出す。
  フックに出すと React Compiler の lint が効くようになったので、描くときの ref の書き換えと effect の中の setState をやめた。
  一覧にページの key を持たせ、ページが変わったら undefined とみなす（`fetch` が変わっただけでは「確認中」に戻らなくなる）
- 体験ページ: `try/fakeLauncher.ts`（仮の launcher と実行）・`try/explain.tsx`（吹き出しの文言）・`try/useChat.tsx`・
  `components/TryChat.tsx`・`components/OpenHere.tsx` に出す。部品と関数を同じ .tsx から出すと react-refresh の lint が止めるため、分けて置く

## 決定事項ログ

### 2026-12-06: リファクタリングを機能のフェーズと分ける

- Phase 48（image）に混ぜず、別のフェーズにする。差分の見分けと、壊れたときの原因の追いやすさのため（ユーザーの判断）

### 2026-12-06: v0.9.0 からの変更を Windows でまとめて確かめる

- Phase 47 でほぼ全部のファイルを移したので、Phase 49 の分だけでなく v0.9.0 からの変更を Windows で一通り見る（ユーザーの判断）。
  結果は HANDOFF.md。意図していない違いは無かった

### 2026-12-06: Windows の `/` 始まりのパスは、読み方を変えずに警告を出す

- Windows では `/`・`\` 1つで始まるパスがいまのドライブの直下を指す。相対のつもりで `/` を書く人が多く、気づかずに踏む
- 読み方は Mac と揃えたままにし、設定を読むときに「設定の問題」へ警告を出す（ユーザーの判断）。
  `image` だけでなく、パスを書く欄（`cwd`・`style`・`scripts`・`include`・`scm.root`・種類キーの値・git の `dir`）すべてに出す
- 変数（`${workDir}` など）を置き換える前の、書いたままの値で見る。`\\` で始まる UNC は除く
- 採らなかった案: Windows だけ `/` 始まりを `${launcherDir}` 起点にする（同じ設定でも Mac と Windows で指す先が変わる）／
  ヘルプに書くだけにする（気づかずに踏む）
- ヘルプは「設定ファイルの編集」に「パスの書き方」の節を足し、「エラーが出たとき」の「設定の問題」から案内する。
  よくある質問の章は、項目が1つのうちは作らない
- テストとヘルプの見本で使う `loadFiles` は platform を linux に固定する（動かす OS で警告の有無が変わらないように）
