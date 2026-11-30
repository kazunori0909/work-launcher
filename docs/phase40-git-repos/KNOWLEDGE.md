# Phase 40 KNOWLEDGE

実機で確かめた挙動と制約。

## Windows（Windows 11・git 2.50。HANDOFF の 2026-11-30 の回答）

- git のコマンド（`clone`・`pull`・`reset --hard @{upstream}`・`clean -fd`・`checkout`）は bat から動かして通る。
  `@{upstream}` も cmd でそのまま渡る。コンソールの日本語も化けない
- `spawn('cmd.exe', [], { detached: true, stdio: 'ignore' })` は、標準入力が NUL になり cmd がすぐ終わる。
  spawn には成功するので、エラーにもならない。
  `cmd.exe /c start "" /d <フォルダ> cmd.exe` なら新しいウィンドウに残る
  （既定のターミナルが Windows Terminal の PC では、そのタブとして開く）
- `start` の引数を Node に引用符でくくらせると、`""` が `"\"\""` になり、開いた cmd のタイトルが `\\` になる。
  `windowsVerbatimArguments: true` にして、自分でくくって渡す
- `start` のタイトルを空（`""`）にすると、開いた cmd が先頭に「このコマンドを処理するにはメモリ リソースが足りません。」と出す。
  名前（フォルダ名）を入れると出ない。フォルダ名に空白・`&`・括弧があっても、引用符でくくれば開ける
- cmd の「コマンドが見つからない」エラーは2行に分かれる
  （「'code' は、内部コマンドまたは外部コマンド、」「操作可能なプログラムまたはバッチ ファイルとして認識されていません。」）。
  最後の1行だけでは何が無いのかわからない
- VS Code の `code` は、Windows ではインストーラー（winget も同じ）が既定で PATH に足す。
  通らないのは、自分でチェックを外したとき・ZIP 版・入れた直後に古い PATH のシェルから起動したときくらい。
  Mac はコマンドパレットから `code` を入れるまで PATH に無い
