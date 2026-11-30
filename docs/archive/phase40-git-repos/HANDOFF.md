# Phase 40 HANDOFF（Mac ⇄ Windows）

依頼と回答のやりとり（書き方は /handoff）。新しい依頼は末尾に足す。

## 2026-11-30 19:00 mac → win: git の表を Windows で確かめる

- 状態: 完了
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

Windows 11 Home（26200）・git 2.50.0.windows.2 で、run-app スキルで動かして確かめた。
ドライバは `window.confirm` を扱えない（Playwright が既定でキャンセルする）ため、
戻すの確認は `window.confirm` を差し替えて文言を記録し、OK を返して確かめた（ダイアログの見た目は見ていない）。

- 環境
  - Windows Terminal: あり（`%LOCALAPPDATA%\Microsoft\WindowsApps\wt.exe`。既定のターミナルも Windows Terminal）
  - VS Code: あり。`where code` → `%LOCALAPPDATA%\Programs\Microsoft VS Code\bin\code` と `code.cmd`
- 手順ごとの結果
  1. 準備: OK（`npm ci`・ビルドとも通った。`repos/` は無かった）
  2. Spoon Knife のクローン: OK
     - コンソールに `C:\…\examples\sample\repos> git clone -- https://github.com/octocat/Spoon-Knife.git spoon` → `終了（コード 0）`
     - 状態は「最新」。日本語の化けなし
  3. Hello-World のクローンと pull: OK（`git pull` → `Already up to date.` → コード 0）
  4. 戻す: OK
     - アプリを開いたまま `README` を書き換えると、押さずに10秒ほどで「変更 1」になった
     - 確認の文言は「Hello-World の手元の変更を捨てて、サーバーの状態に戻します。手元だけのコミットも消えます。新しく作ったファイルは残します。」
     - OK で `git fetch --prune` → `git reset --hard @{upstream}` が通り、`README` が戻った（`@{upstream}` も bat で通る）
  5. 完全に戻す: OK
     - `new.txt` と `README` の書き換えで「変更 2」
     - `git clean -fd` まで通り（`Removing new.txt`）、`git status` が空になった
  6. ブランチの一覧: OK
     - test-branch にいる間は「サーバーのブランチなし」で、pull は押せない
     - 一覧に master と test-branch（✓）が出て、master を選ぶと `git checkout master` で切り替わった
     - 一覧はローカルのブランチだけ（origin/octocat-patch-1・origin/test は出ない。PLAN どおり）
  7. フォルダ・ターミナル
     - フォルダを開く: OK（エクスプローラーが `repos\Hello-World` で開いた）
     - ターミナルを開く（Windows Terminal）: OK（`PS C:\…\examples\sample\repos\spoon>` で開いた）
     - **cmd に切り替えるとき: NG**。`WindowsApps` を PATH から外して押すと、何も開かず、エラーも出ない（下の「直した方がよい」）
  8. 履歴: OK
     - 分岐の図・ref（master・origin/master・origin/HEAD・test-branch）・件名・作者・日時・ハッシュが重ねて出た
     - Esc で閉じる。背景（ダイアログの外）のクリックで閉じる
  9. GitHub で開く: OK（既定のブラウザ（Chrome）で octocat/Hello-World が開いた）
  10. VS Code で開く
      - `code` が PATH にあるとき: OK（「ようこそ - Hello-World - Visual Studio Code」が開いた。コンソールには何も出ない）
      - `code` を PATH から外したとき: コンソールにエラーが1行出る。
        `■ Hello-World: VS Code で開く: 操作可能なプログラムまたはバッチ ファイルとして認識されていません。`
  11. 見た目: OK
      - 列の幅は崩れていない
      - 「…」の一覧はボタンの真下に出て、戻す・完全に戻す／区切り線／履歴・GitHub・VS Code の順で並ぶ

- 直した方がよいと気づいたこと（コードは直していない）
  1. **cmd に切り替えても開かない**（[src/main/git.ts](../../../src/main/git.ts) の `openTerminal`）
     - `spawn('cmd.exe', [], { detached: true, stdio: 'ignore' })` は、標準入力が NUL になり cmd がすぐ終わる（node だけでも同じで、終了コード 0）。
       spawn には成功するので、エラーにもならない
     - `spawn('cmd.exe', ['/c', 'start', '""', '/d', dir, 'cmd.exe'], { detached: true, stdio: 'ignore', windowsHide: true })` なら cmd が残った
       （この PC は既定のターミナルが Windows Terminal なので、そのタブとして開いた）
  2. **`code` が無いときのエラーが半分しか出ない**
     - cmd のメッセージは「'code' は、内部コマンドまたは外部コマンド、」「操作可能なプログラムまたはバッチ ファイルとして認識されていません。」の2行
     - `runTool` は最後の1行だけを出すので、何が見つからないのかがわからない。最後の2行を出すか、全部をコンソールに出すとよい
  3. サンプルの `bat: code .` は、このままでよい（mac の `sh` のような代わりの手は要らない）
     - Windows のインストーラーは「PATH への追加」がはじめから選ばれていて、winget で入れても通る
     - 通らないのは、自分でチェックを外したとき・ZIP 版・入れた直後に古い PATH のシェルから起動したときくらい
     - mac は逆で、コマンドパレットから `code` を入れるまで通らない。`sh` に代わりの手があるのはそのため

## 2026-11-30 20:30 mac → win: cmd のターミナルと scm.open のエラーの直しを確かめる

- 状態: 完了
- 関連: 前の依頼「git の表を Windows で確かめる」の回答の「直した方がよい」1・2

### 依頼

- 背景:
  - 前の回答の指摘を受けて、src/main/git.ts を直した
  - 1つ目: Windows Terminal が無いときの cmd を、`cmd.exe /d /c start "" /d <フォルダ> cmd.exe` で開くようにした。
    回答で通った形に、AutoRun を読まない `/d` を足している
  - 2つ目: `scm.open` が失敗したときは、最後の出力を5行まで出すようにした
- やってほしいこと:
  1. 準備

     ```powershell
     git pull
     npx electron-vite build
     ```

  2. 前と同じく `WindowsApps` を PATH から外して起動し、「ターミナルを開く」を押す
     - cmd がそのリポジトリのフォルダで開くか（既定のターミナルが Windows Terminal なら、そのタブでよい）
     - 開いたときに、黒いウィンドウが一瞬出て消えるなどのちらつきがないか
     - フォルダ名に空白があっても開くか（`examples/sample/launcher/config.local.yaml` で `dir: "with space"` の行を足すなど）
  3. `code` を PATH から外して起動し、「…」→「VS Code で開く」を押す
     - コンソールに cmd のエラーが2行とも出るか
- 返してほしいもの:
  - 手順ごとの結果（OK / NG）。NG ならコンソールの出力
  - 試すために足した `config.local.yaml` は、消すか元に戻しておく

### 回答

b76eca3 をビルドし、run-app スキルで確かめた。`WindowsApps` と VS Code の bin を PATH から外して起動した（`where wt code` はどちらも見つからない）。

1. 準備: OK
2. ターミナルを開く（cmd）: OK
   - 空白のあるフォルダ: OK。
     `config.local.yaml` に `git` ページの項目を足し、手元の Hello-World を `dir: "with space"` でクローンした（`git clone -- C:/…/Hello-World "with space"`）。
     「ターミナルを開く」で、`C:\…\examples\sample\repos\with space>` の cmd が開いた（既定のターミナルが Windows Terminal なので、そのタブとして開く）
   - ちらつき: なし。押した前後で、見えているウィンドウを 30 ミリ秒ごとに数えた。
     新しく出たのは Windows Terminal（`CASCADIA_HOSTING_WINDOW_CLASS`）だけで、コンソールのウィンドウ（`ConsoleWindowClass`）が出て消えることはなかった
   - 試した `config.local.yaml` は元に戻し、`repos/with space` も消した
3. VS Code で開く（`code` なし）: OK。コンソールに2行とも出た

   ```text
   ■ Hello-World: VS Code で開く: C:\Project\work-launcher\examples\sample\repos\Hello-World>code .
   'code' は、内部コマンドまたは外部コマンド、
   操作可能なプログラムまたはバッチ ファイルとして認識されていません。
   ```

   1行目には、bat がエコーしたコマンドの行（`…\Hello-World>code .`）も入る。
   どのコマンドが失敗したかがわかるので、このままでもよいと思う

- 気づいたこと（コードは直していない）
  1. **開いた cmd のタブのタイトルが `\\` になる**（空にならない）→ **Windows で直した**（src/main/git.ts。KNOWLEDGE.md にも書いた）
     - 原因: Node が引数の `""` を `"\"\""` と書き換えて渡し、`start` がそれをタイトルとして読む
     - `windowsVerbatimArguments: true` にして、`start "<フォルダ名>" /d "<フォルダ>" cmd.exe` を自分で引用符でくくって渡すようにした
     - タイトルを空（`""`）にすると、開いた cmd が先頭に「このコマンドを処理するにはメモリ リソースが足りません。」と出したので、フォルダ名を入れた
     - `with space` と `a&b (x)` のフォルダで、タイトルがフォルダ名になり、そのフォルダで開くのを確かめた（余計な行は出ない）
  2. **開いた cmd が、アプリの親の出力の管を受け継いでいるらしい**。
     ドライバ（Playwright）で起動したときは、アプリを終了しても開いた cmd を閉じるまでドライバが終わらなかった（2回とも同じ。cmd を閉じるとすぐ終わる）。
     `wt.exe` を直接開いたとき（前の依頼）は起きなかった。
     エクスプローラーから起動したアプリで困ることはなさそうだが、`npm run dev` のようにターミナルから起動したときに影響があるかは見ていない
  3. 開いた Windows Terminal が、手前の VS Code の裏に開くことがあった（ドライバで動かしたときの1回。手で押したときは見ていない）
