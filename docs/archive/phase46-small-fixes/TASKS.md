# Phase 46 タスク

## 1. gallery でフォルダを開けるようにする

- [x] gallery に見出し行（フォルダ名・ファイルの数）を出し、押すとフォルダを開く
- [x] `folderName`・`fileCount` を sounds と共用にする
- [x] config.md・ヘルプ（日・英）・changelog に書く（sounds の題を押すと開くことも）
- [x] 実機で見出しが出ることを確かめる

## 2. ヘルプの書き方の例の items を YAML から作る

- [x] YAML → items の仮想モジュールのプラグインを作る（アプリ・サイト・テストで共用）
- [x] examples.ts・examples.en.ts から items を消し、画面は仮想モジュールから引く
- [x] helpIcons（サイトに入れるアイコン）が YAML のアイコンも拾うようにする
- [x] アプリのヘルプとサイトで見本が出ることを確かめる

## 3. ボタンでない種類の列挙を、ボタンの種類の表から決める

- [x] `ButtonItem`・`isButton()` を作り、アイコン・押したときの処理・押せるか・ボタングループの確かめで使う
- [x] パスの最後の部分を取る処理を `folderName()` にまとめる

## 4. スキルと CLAUDE.md の、呼び方で結果が変わる箇所を直す

- [x] phase-new にブランチを切る手順と、いつ使うかの言葉を足す
- [x] handoff と CLAUDE.md に、HANDOFF.md だけは commit してよいと書く

## 5. パスの最後の部分と、設定の変数の置き換えを1か所にまとめる

- [x] `folderName()` を `core/paths.ts` に移し、写しを消す
- [x] 変数の置き換えを `core/expand.ts`（Node に依存しない）に移し、体験ページの写しを消す
- [x] 実機でタイトル・gallery と sounds の見出し・confirm の select を、体験ページで `${workDir}` の置き換えを確かめる

## 共通

- [x] 個人情報チェック（追跡ファイルに実値が混入していないか）
