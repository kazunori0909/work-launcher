# Phase 40 HANDOFF（Mac ⇄ Windows）

依頼と回答のやりとり（書き方は /handoff）。新しい依頼は末尾に足す。

## 2026-11-30 19:00 mac → win: git の表を Windows で確かめる

- 状態: 依頼中
- 関連: PLAN.md の「操作」・決定事項ログ（2026-11-28 〜 2026-11-30）、docs/config.md 3.11

### 依頼

- 背景:
  - git のリポジトリを表で扱う `git` 項目を作った。Mac では確かめ済み
  - 次のものは Windows でしか確かめられない
    - git のコマンドを bat で動かすこと
    - Windows Terminal（無ければ cmd）で開くこと
    - エクスプローラーで開くこと
    - `scm.open` の `bat: code .`
  - サンプルの案件（`examples/sample`）の「git」タブに、octocat の公開リポジトリが2つある
    - Hello-World と Spoon Knife（`spoon` フォルダ）
    - クローンする先は `examples/sample/repos/`（gitignore 済み）
  - 「…」の一覧には次が並ぶ
    - 戻す・完全に戻す・履歴を見る・GitHub で開く
    - `scm.open` で足した「VS Code で開く」（examples/sample/launcher/config.yaml）
- やってほしいこと:
  1. 準備

     ```powershell
     git fetch origin
     git switch phase40/git-repos
     npm ci
     npx electron-vite build
     ```

     `examples/sample/repos/` が残っていれば消しておく（クローンから試すため）。
     動かすのは run-app スキルでも、`npm run dev` で開いて手で押すのでもよい。
     戻すの確認ダイアログ（`window.confirm`）は、手で押す方が確かめやすい

  2. Spoon Knife の「クローン」を押す
     - コンソールに `git clone` が出て、終わると状態が「最新」になるか
     - 日本語が化けないか
  3. Hello-World もクローンし、「pull」を押す。コンソールに `git pull` が出て、成功で終わるか
  4. 戻す
     - Hello-World の `README` を書き換えると、状態が「変更 1」になるか（10秒ごとに取り直す）
     - 「…」→「変更を元に戻す」で確認が出るか
     - OK で `README` が元に戻るか
  5. 完全に戻す
     - Hello-World に新しいファイル（`new.txt`）を作り、`README` も書き換える
     - 「…」→「新しいファイルも消して元に戻す」で、両方とも消える・戻るか
  6. ブランチの一覧
     - Hello-World で `git switch -c test-branch` を実行してから、ブランチ名のボタンを押す
     - master と test-branch が出て、選ぶと切り替わるか
     - 終わったら master に戻す
  7. 行のボタン「フォルダを開く」「ターミナルを開く」
     - エクスプローラー・Windows Terminal がそのリポジトリのフォルダで開くか
     - Windows Terminal が無い PC なら、cmd で開くか
  8. 「…」→「履歴を見る（直近 30 件）」
     - 分岐の図・件名・作者・日時が重ねて出るか
     - Esc・外側のクリックで閉じるか
  9. 「…」→「GitHub で開く」で、既定のブラウザにリポジトリのページが開くか
  10. 「…」→「VS Code で開く」
      - VS Code がそのフォルダで開くか
      - VS Code が無い・`code` が PATH に無いときは、コンソールに何が出るか
  11. 「…」の一覧と表の見た目（列の幅・メニューの位置）が崩れていないか、スクリーンショットで確かめる
- 返してほしいもの:
  - 手順ごとの結果（OK / NG）。NG ならコンソールの出力と、スクリーンショットの要点
  - Windows Terminal・VS Code の有無と、PATH に `code` があるか（`where code` の結果）
  - 直した方がよいと気づいたこと（コードは直さず、回答に書く）

### 回答

（受けた側が書く）
