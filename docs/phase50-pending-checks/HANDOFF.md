# Phase 50 HANDOFF（Mac ⇄ Windows）

依頼と回答のやりとり（書き方は /handoff）。新しい依頼は末尾に足す。

## 2026-12-06 23:59 mac → win: Steam が無いときの Info の steam の表示

- 状態: 依頼中
- 関連: PLAN.md の「課題」の3つ目（Steam の入っていない Windows）

### 依頼

- 背景:
  - Info の組み込みの `steam` は、Windows では次の PowerShell を動かし、出力から `"version" "<数字>"` を取る
    （`src/core/info/builtinTools.ts` の `WIN_STEAM_SCRIPT`）
  - 判定は `src/core/info/parse.ts` の `toolResult`。コマンドが失敗（終了コードが 0 以外）なら「未インストール」、
    成功したのにエラー出力を含む出力が pattern に当たらなければ「pattern が一致しません」と出る
  - Steam が無いと PowerShell がエラーを出す。そのときの終了コードしだいで、出る表示が変わる。
    Phase 21 では Steam の無い PC が無く、確かめられていない
  - Steam は**消さない**。組み込みと同じスクリプトで、レジストリのキーやフォルダだけを差し替えたツールを案件の設定に足して確かめる
- やってほしいこと:
  1. `git fetch` して `phase50/pending-checks` をチェックアウトし、`npx electron-vite build` する
  2. `examples/sample` をスクラッチパッドにコピーし、空のフォルダ `%TEMP%\wl-empty-steam` を作る
     （`%TEMP%\wl-no-such-steam` は作らない）
  3. コピーした `launcher/config.yaml` の `info.tools`（`[git, node, …]` の1行）を、次のブロックに置き換える
     （比べるために組み込みの `steam` を先頭に残す。字下げは元の `tools:` に合わせる）

     ```yaml
     tools:
       - steam
       # A: レジストリのキーが無い（一度も入れていない PC）
       - name: steam-A-no-key
         command: |-
           powershell -NoProfile -NonInteractive -Command "Get-ChildItem (Join-Path (Get-ItemProperty 'HKCU:\Software\Valve\SteamNoSuchKey').SteamPath 'package\steam_client_win*.manifest') | Sort-Object Name -Descending | Select-Object -First 1 | Get-Content -TotalCount 5"
         pattern: '"version"\s+"(\d+)"'
       # B: キーは残っていて、フォルダはあるが manifest が無い（消したあとにキーだけ残った PC）
       - name: steam-B-empty-dir
         command: |-
           powershell -NoProfile -NonInteractive -Command "Get-ChildItem (Join-Path ($env:TEMP + '\wl-empty-steam') 'package\steam_client_win*.manifest') | Sort-Object Name -Descending | Select-Object -First 1 | Get-Content -TotalCount 5"
         pattern: '"version"\s+"(\d+)"'
       # C: キーは残っていて、フォルダも無い
       - name: steam-C-no-dir
         command: |-
           powershell -NoProfile -NonInteractive -Command "Get-ChildItem (Join-Path ($env:TEMP + '\wl-no-such-steam') 'package\steam_client_win*.manifest') | Sort-Object Name -Descending | Select-Object -First 1 | Get-Content -TotalCount 5"
         pattern: '"version"\s+"(\d+)"'
     ```

  4. `/run-app` でコピーした案件を開き、Info のタブでツールの欄のスクリーンショットを撮る
     （`click button.tab:has-text("Info")` → `sleep 5000` → `ss info-steam`）
  5. 3つのコマンドを PowerShell で1つずつ直接動かし、`$LASTEXITCODE` と、出た文字（エラーも含む）の先頭の数行を見る
- 返してほしいもの:
  - `steam`・A・B・C のそれぞれに、Info に出た表示（バージョン／未インストール／pattern が一致しません）
  - A・B・C の `$LASTEXITCODE` と、出た文字の先頭の数行
  - 「pattern が一致しません」が出たら、どれで出たか。コードは直さず、気づいた直し方があれば書く

### 回答

（受けた側が書く）
