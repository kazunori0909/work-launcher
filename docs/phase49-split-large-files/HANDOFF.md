# Phase 49 HANDOFF（Mac ⇄ Windows）

依頼と回答のやりとり（書き方は /handoff）。新しい依頼は末尾に足す。

## 2026-12-06 22:30 mac → win: ファイルの分割で Windows の Info・git の表が変わっていないか

- 状態: 依頼中
- 関連: PLAN.md の「分け方」

### 依頼

- 背景: Phase 49 で、動作を変えずに大きいファイルを分けた。
  - `src/core/info/info.ts` を `types.ts`・`parse.ts`・`windows.ts`・`labels.ts` に分けた（Windows の PowerShell・レジストリの読み取りは `windows.ts`）
  - `GitTable.tsx` の状態の取得と操作を `useGitRepos.ts` に出した。一覧はページが変わったときだけ「確認中」に戻る形に書き直した
  - 体験ページ（`site/`）の `TryLauncher.tsx` を分けた
  - Mac では、テスト・実機（Info・git の表・メニュー・履歴・ブランチ）・体験ページで変わりがないことを確かめた。Windows だけの経路（PowerShell の出力の読み取り・レジストリ・Windows のツールの取り方）はまだ見ていない
- やってほしいこと:
  1. `git fetch && git switch phase49/split-large-files && git pull` のあと `npm ci`
  2. `npm run lint`・`npm run typecheck`・`npx vitest run` が通るか
  3. `npx electron-vite build` のあと、`/run-app` で `examples/sample` を開き、次を見る
     - Info タブ: OS（バージョン・ビルド）・言語（システムロケールと cp）・CPU・メモリ（内訳の 8 GB × 2・DDR4-… など）・GPU（ドライバーのバージョン、NVIDIA なら両方の表記）・ドライブ（ネットワークドライブを含む）・レジストリ・ツール（steam・epic を含む）が、`main` のときと同じに出るか
     - Info の「テキストでコピー」の中身が崩れていないか（`eval` で `navigator.clipboard.readText()` を見るか、画面の表示と見比べる）
     - git タブ: 状態・ブランチの一覧・「…」メニュー・履歴が出るか。別のタブへ移って戻ったとき、一度「確認中」になってから状態が出るか
  4. 違いが疑わしければ、`git switch main` で同じ画面を撮って見比べる
- 返してほしいもの: 2 の結果（件数）、3 で `main` と違ったところ（無ければ「違いなし」）、気づいたこと。
  スクリーンショットは貼らず、違いだけを文で。コンピュータ名・ユーザー名・IP などは伏せ字にする

### 回答

（受けた側が書く）
