# WorkLauncher — 何がどこにあるか

**このファイルはプロジェクトの地図。** 守るルールは [CLAUDE.md](CLAUDE.md)、
決定の理由は [docs/](docs/README.md) にある。

## 概要

開発案件ごとの「ランチャー」を、Windows / macOS で動くデスクトップアプリとして提供する OSS。

- アプリ本体はビルドして配布する。使い方は2通り: ポータブル版（Windows のみ）を案件リポジトリに同梱する／各 PC にインストールする
  （→ docs/config.md「使い方」）
- 案件側はリポジトリに設定ファイル（`work.launcher` と `launcher/`）を置くだけで、
  ページ・ボタンを定義できる。個人用のローカル設定で追加・上書きもできる

## 技術スタック

Electron（雛形 electron-vite、配布 electron-builder）+ TypeScript。設定は YAML（宣言）と JS（処理）。
開発はホストで行う（devcontainer なし）。詳細は Phase 1 で詰める（→ docs/archive/phase1-overall-design/PLAN.md）。

## フォルダ構成

```
docs/        # 開発フェーズの記録（README.md が索引）
  config.md  # 設定ファイル仕様（実装の正）
  design.md  # いま有効な設計の決定と理由（トピックごと）
  knowledge.md  # 実機・OS・外部ツールで確かめた挙動（トピックごと）
  writing.md  # 日本語の文章の書き方と、画面での改行（出典つき）
  release.md  # リリースの手順（メンテナー向け）
  archive/   # 閉じたフェーズの当時の記録（編集しない）
src/core/      # Electron 非依存のロジック（vitest でテスト）。機能ごとのフォルダに分け、型はそのフォルダの types.ts に置く
  config/      #   設定の読み込み（load/。項目の種類の表は load/items.ts）・合成・変数の置き換え。Project などの型
  page/        #   項目とページ（Item・Page の型、押せるか、select の値）
  run/ script/ #   コマンドの実行／scripts の JS の呼び出し（ctx）
  open/ embed/ #   外部に開く（スキーム・Office）／埋め込み（リンクの解決・アラート）
  console/ git/ info/ media/ update/ app/  #   それぞれの機能（media は gallery・sounds、app は最近の案件・テーマ）
  info/builtinTools.ts #   Info の組み込みのツールの表（ツールを足すときはここだけ直す）
  ipc/         #   メイン ↔ 画面の IPC の約束（contract.ts。チャンネル名と型）。引数の確かめ方は args.ts
  i18n/ shared/ #   表示の言語と辞書（ja.ts が正、en.ts は型で揃える）／機能をまたぐ小物
src/main/      # Electron メインプロセス。core と同じ名前の機能のフォルダに分ける（index.ts は入口、ipc.ts は IPC のつなぎ）
  app/session.ts #   ウィンドウごとの状態
  info/toolVersion.ts #   Info のツールの取り方（Electron 非依存）
  infra/       #   機能をまたぐ OS まわり（JSON の保存・シェルの PATH・exec・ファイルの見張り）
src/preload/   # プリロード（core/ipc/contract.ts の約束を ipcRenderer につなぐだけ）
src/renderer/  # 画面（React）。機能のフォルダに、表示（*.tsx）・状態と操作の hook（use*.ts）・CSS を一緒に置く
  app/         #   App・開始画面・言語とテーマの切り替え・設定の誤りの一覧
  features/    #   page（項目を描く PageView）・embed・console・git・info・media・update
  shared/      #   機能をまたぐ部品（ui/）と処理（アイコン・確認・オーバーレイ・色付け）
  styles/      #   全体の CSS（base.css・code.css）。index.css が各フォルダの CSS を後勝ちの順に並べる
  help/        #   組み込みのヘルプ（Web サイトでも描く）。章は sections/<言語>/（一覧は各 index.ts）、書き方の例は examples.ts と examples.en.ts（YAML だけを書き、項目はビルドで作る: scripts/helpItems.ts）。アプリ / Web の出し分けは parts.tsx の OnlyApp・OnlyWeb
build/ resources/  # アイコン等（electron-builder 用）。アイコンの元は build/icons/*.svg（npm run icons で書き出す）
scripts/     # 開発用のスクリプト（make-icons.mjs・ビルドでライセンス一覧を作る licenses.mjs・個人情報チェック check-personal-info.mjs・ツールの取得の確認 check-tools.mjs・Release 本文を作る release-notes.mjs・ヘルプの例の YAML を項目にする helpItems.ts）
site/        # GitHub Pages のサイト（Astro）。章の本文はヘルプのものを描き、トップなど Web だけのページを足す。文言は src/i18n.ts。
             #   アプリの icons.ts・embed.tsx（JS を小さくする）と confirm.ts（体験ページの注意書き）をビルドで差し替える（astro.config.mjs）
examples/sample/  # 動作確認用の案件（開発中は既定でこれを開く）
mise.toml    # Node.js のバージョン固定
.claude/skills/  # phase-new / phase-close / run-app（実機を Playwright で動かす）/ handoff（Mac ⇄ Windows）/ check-tools（ツールを入れて消して取得を確かめる）
.github/changelog.yaml  # リリースノートの正（サイトのリリースノートと Release 本文の「主な変更」を作る。読み込みは src/core/update/changelog.ts）
.claude/settings.json  # hook（commit・push の前の個人情報チェック）
```
