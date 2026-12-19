# リリースの手順

メンテナー向けの手順。ブランチとリリースの決まりは [CLAUDE.md](../CLAUDE.md) の「ブランチとリリース」、理由は [design.md](design.md) の「CI と開発の進め方」にある。

`main` は保護している。変更は PR で入れ、CI（Windows と macOS での lint・typecheck・test）が通ってからマージする。`v*` のタグを push できるのは管理者だけ。

1. ブランチ `chore/release` で `package.json` の `version` を上げ（例: `0.1.0`）、[.github/changelog.yaml](../.github/changelog.yaml) の `unreleased` をそのバージョンと日付に書き換える。PR を作ってマージする
2. `git tag -a v0.1.0 -m v0.1.0 && git push origin v0.1.0` を実行する。注釈付きタグにしておくと、タグのページに最後のコミットのメッセージではなくバージョンが出る
3. GitHub Actions が Windows と macOS でビルドし、ファイルを添えた下書きの Release を作る。タグと `package.json` のバージョンが一致していないと失敗する
4. Releases のページで下書きを確かめてから「Publish release」を押す。本文の「主な変更」は changelog.yaml から作られ、直すならそちらを直す。公開した Release はあとから変えられない（Immutable releases）

リリースせずにビルドだけしたいときは、Actions タブから Release ワークフローを手動で実行する。できたファイルは、その実行の Artifacts に置かれる。

アプリに入れるライブラリのライセンスの一覧は、ビルドのときに `scripts/licenses.mjs` が集める。
