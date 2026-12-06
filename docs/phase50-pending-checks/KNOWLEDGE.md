# Phase 50 で確かめた挙動

## sounds の形式（Mac・Electron の Chromium）

- m4a（AAC）・aac（ADTS）・flac は一覧に並び、長さが読め、再生すると時間が進む
- AAC の2つは、元の wav より長さが 0.3〜0.4 秒ほど長く出る（エンコーダが前後に足す無音のぶん。5.7 → 6.1 秒、0.7 → 1.0 秒）
- 中身の無い（0 バイトの）wav は一覧に並び、長さが `-:--` になる
- 見本を作るとき: macOS の `afconvert` は m4a・aac・flac は書けるが、mp3・ogg・opus は書けない。
  アプリの MediaRecorder も webm（opus）と mp4（aac）しか書けない

## git の履歴のダイアログ（ダークテーマ）

- 枠・グラフの線・ブランチの札・文字の色とも、ライトと同じ形で読める。直すところは無い

## Steam の入っていない Windows での Info の steam（HANDOFF の回答）

- 組み込みと同じスクリプトでキーやフォルダを差し替えて確かめた。どの場合も「未インストール」と出る
  - レジストリのキーが無い: `Get-ItemProperty` が失敗し、PowerShell は終了コード 1 を返す
  - キーはあり、フォルダが無い・フォルダに `package` が無い: `Get-ChildItem` が失敗し、終了コード 1
  - `package` はあり、manifest だけが無い: ワイルドカードが何にも当たらないのはエラーにならず、終了コード 0 で出力が空。
    出力が空なので mismatch にならない
- PowerShell 5.1 の `-Command` は、エラーで止まると終了コード 1 を返す。いまの判定（`toolResult`）のままでよい
