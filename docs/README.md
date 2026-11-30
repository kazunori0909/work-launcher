# WorkLauncher 開発ドキュメント

このディレクトリには、開発フェーズごとの計画・作業記録を格納する。
構成は [AGENTS.md](../AGENTS.md)、開発ルールは [CLAUDE.md](../CLAUDE.md) を参照。

進行中のフェーズは `docs/phase<N>-<slug>/` に以下を持つ:

- `PLAN.md` — 設計上の選択とその理由
- `TASKS.md` — 作業チェックリスト
- `KNOWLEDGE.md`（任意）— 実機・OS・外部ツールで判明した挙動・制約
- `HANDOFF.md`（任意）— Mac と Windows の Claude どうしの依頼と回答（`/handoff`）

完了したフェーズは `/phase-close`（ユーザーが明示的に指示したときのみ）で閉じる。

- いまも有効でコードに表れない決定は [design.md](design.md)、OS の挙動は [knowledge.md](knowledge.md) の
  トピックへ書き換えて反映する（**いまの正**）
- フォルダは要約せずに `archive/` へ移し、以後は編集しない（**当時の記録**）。経緯を遡るときだけ開く

新規フェーズの追加は `/phase-new` で行う。

## 開発フェーズ記録

**この表は Phase 番号の索引。** 当時の記録は `archive/phase<N>-*/` にある。

- **🚧** … 進行中。`docs/phase<N>-<slug>/` に PLAN.md・TASKS.md がある
- 要点は1行の見分けが付く程度にとどめる

| #   | フェーズ            | 要点                                   |
| --- | ------------------- | -------------------------------------- |
| 1   | 全体設計 ✅         | 技術選定と設定ファイルの書き方を決める |
| 2   | 最小構成の実装 ✅   | 設定読み込み・実行・コンソール         |
| 3   | Markdown の表示 ✅  | 埋め込み md・html とヘルプの章立て     |
| 4   | Info ページ ✅      | Mac の情報を表示する                   |
| 5   | 設定の分離 ✅       | 起動用ファイルと設定 YAML を分ける     |
| 6   | Windows 対応 ✅     | Office・bat・Info を Windows で動かす  |
| 7   | 設定フォルダ ✅     | `.launcher/` を `launcher/` にする     |
| 8   | リリースビルド ✅   | Actions でビルドし Releases で配る     |
| 9   | グループと選択 ✅   | 枠・ボタングループ・select             |
| 10  | イベント ✅         | change・起動・終了の前後に関数を呼ぶ   |
| 11  | リファクタリング ✅ | 構成の整理とテストの軽量化             |
| 12  | 公開の準備 ✅       | 作り直しと GitHub のセキュリティ設定   |
| 13  | URL のスキーム ✅   | 外部に開くスキームを許可リストで絞る   |
| 14  | ポータブル起動 ✅   | zip で埋め込み、約8秒を約3.7秒にした   |
| 15  | コードの色付け ✅   | ヘルプのコード見本に highlight.js で色 |
| 16  | md のコード ✅      | md のコードの色・インラインの折り返し  |
| 17  | CI の絞り込み ✅    | docs だけの変更では check を飛ばす     |
| 18  | 関数から項目 ✅     | ctx から url・Office・実行系を呼ぶ     |
| 19  | CI の重複 ✅        | main への push では CI を流さない      |
| 20  | Mac のゲーム ✅     | Mac でも Steam・Epic のバージョン      |
| 21  | ツールの定義 ✅     | 組み込みのツールを1ファイルの表にする  |
| 22  | リリースノート ✅   | 冒頭の案内を表と README へのリンクに   |
| 23  | 作業フォルダ起点 ✅ | open・Office の相対パスを workDir 起点 |
| 24  | ローカル設定 ✅     | ヘルプから config.local.yaml を作る    |
| 25  | 多言語対応 ✅       | 画面とヘルプを ja / en で切り替え      |
| 26  | 設定の言語の表 ✅   | label などを { ja, en } でも書ける     |
| 27  | 記録の archive ✅   | いまの正と当時の記録を分ける           |
| 28  | ツールを増やす ✅   | ruby・go・rust・php と確認の自動化     |
| 29  | Web サイト ✅       | ヘルプを正に GitHub Pages を作る       |
| 30  | 脆弱性の情報 ✅     | Info のツールに Zero Wire へのリンク   |
| 31  | 絞り込みの修正 ✅   | コンソールの絞り込みを全行に効かせる   |
| 32  | 体験ページ ✅       | サイトで画面を触り、挙動を吹き出しで   |
| 33  | エディタと AI ✅    | エディタと生成 AI のアプリ・CLI        |
| 34  | 置き場所の整理 ✅   | 紛らわしい名前と置き場所を直す         |
| 35  | 項目の状態 ✅       | YAML・JS で値と押せる状態を変える      |
| 36  | 大量の出力 ✅       | 行を DOM に直接足し、送信をまとめる    |
| 37  | 表示の項目 ✅       | details・アラート・image を足す        |
| 38  | ヘルプの装飾 ✅     | ヘルプにアラートと折りたたみを使う     |
| 39  | 言語とテーマ ✅     | 言語の一覧とライト・ダークの切り替え   |
| 40  | git の表 ✅         | リポジトリを表で扱う項目               |

## 次に扱う候補

**まだフェーズにしていない課題。** 次のフェーズを決めるときにここから選ぶ。
フェーズにしたら（`/phase-new`）、ここから消す。経緯は括弧内の PLAN.md を見る。

- 設定ファイルの JSON Schema を作り、エディタで補完と誤りの指摘を出す（Phase 11 の C のあとが作りやすい）（→ phase11）
- eslint 10 に上げる。eslint-plugin-react が対応してから（Dependabot の PR を 2026-11 に閉じた）（→ phase12）
- TypeScript 7 に上げる。lint が通らない（typescript-eslint の対応待ちと思われる）（→ phase12）
- Electron 46（安定版は 2027-01 予定、Node 26 入り）に上げ、`@types/node` も 26 にする（2026-11）
- Dependabot #1（minimatch の DoS、開発用の依存のみ）の残り。electron-builder が minimatch 11 に上げたら更新で消す（27 alpha でも ^10、2026-11）
- 画像を並べたギャラリーのページを作る（image 項目の拡大表示を使う）（→ phase37）
- 署名を入れる。Win は SignPath Foundation（無償・審査あり）、mac は Apple Developer Program。使う人が出てから（2026-11 に見送り）（→ phase8）
- git の履歴に、ほかのブランチ（`--all`）も出すか決める（→ phase40）
- git の履歴のダイアログを、ダークテーマで確かめる（→ phase40）
- Steam の入っていない Windows で、Info の steam が「pattern が一致しません」ではなく「未インストール」と出るか確かめる（→ phase21）
- 組み込みのツールに pnpm・yarn（corepack の確認ダイアログに注意）・bun・deno・uv・gh・Unity Hub・Visual Studio を足す（→ phase28）
- Windows の antigravity で、更新のあとアンインストール情報に古いキーと新しいキーが並ぶか確かめる。並べば DisplayVersion の大きい方を取る（→ phase33）
- Windows で Info の「更新」のときにレジストリの PATH を読み直す（いまはアプリを起動し直すまで、入れたツールが見えない）（→ phase28）
- `function` の `wait: true` で受け取る出力に上限が無い。大量に出すコマンドで困る例が出たら考える（→ phase36）
