# 設計の決定

**いま有効な設計の決定と、その理由。** 全文は読まず、見出しで検索して節だけ読む。

- コードや [config.md](config.md) を読めば分かることは書かない。「なぜそうしたか」「採らなかった案」だけを書く
- 決定が変わったら、追記ではなく項目を書き換える。古い決定は archive に残っている
- 各項目の末尾に `（由来: [Phase N](archive/phase<N>-<slug>/PLAN.md)）` を付ける
- 項目は、フェーズを閉じるとき（`/phase-close`）か、そのトピックに触れたときに archive から拾って足す

## 設定ファイル

- よく使う「初期値に戻す」「値で押せなくする」は、YAML でも書けるようにする（`reset`・`enabledWhen`・`disabledWhen`）。
  関数を書くのは利用者に手間なため。はじめは JS だけにしていた（由来: [Phase 35](archive/phase35-ctx-item-state/PLAN.md)）
- 押せる・押せないの条件は「select の ID: 値」の表だけにし、式は書けない。読み違いを避けるためで、複雑な条件は関数の `ctx.disable` で書く。
  隠す機能（`hiddenWhen`）は入れない。ボタンそのものを隠すのは、管理者モードのような別の仕組みで考える（由来: [Phase 35](archive/phase35-ctx-item-state/PLAN.md)）
- YouTube などネットの動画は埋め込まない。外部への通信と CSP をゆるめることが要り、社内やオフラインの環境では出ないため。
  開くなら `url`・`open` で足りる（由来: [Phase 37](archive/phase37-display-items/PLAN.md)）。
  手元のフォルダの動画は `gallery` で並べて再生する。外部へ通信しないので、CSP は `wl-file:` を足すだけで済む（由来: [Phase 43](archive/phase43-gallery/PLAN.md)）
- ランチャーのフォルダの外のファイルを読めるのは、書いた人が自分で指すパス（`image`・`gallery` など）だけにする。
  md・html の画像は中身を細かく見ないまま置かれがちなので、ランチャーのフォルダの中と `https` に限る（由来: [Phase 48](archive/phase48-image-outside-folder/PLAN.md)）
- `image` のパスは他のパスの項目と同じに読む（相対は `${launcherDir}` 起点、`/` 始まりは OS の絶対パス）。
  `/` 始まりは以前ランチャーのフォルダ起点だった。相対を `${workDir}` 起点にして gallery と揃える案は、ポータブル版で `cwd` を変えた案件の相対パスがずれるため採らない（由来: [Phase 48](archive/phase48-image-outside-folder/PLAN.md)）
- Windows で `/`・`\` 1つで始まるパス（いまのドライブの直下を指す）は、読み方を Mac と揃えたまま「設定の問題」に警告を出す。相対のつもりで `/` を書く人が多いため。
  変数を置き換える前の、書いたままの値で見て、`\\` で始まる UNC は除く。Windows だけ `/` 始まりを `${launcherDir}` 起点にする案（同じ設定でも OS で指す先が変わる）と、
  ヘルプに書くだけの案（気づかずに踏む）は採らなかった（由来: [Phase 49](archive/phase49-split-large-files/PLAN.md)）
- 数値を選ぶ項目は `slider` にし、select の一種として扱う（radio・checkbox と同じ形）。値の参照・記憶・`change`・`reset`・`enabledWhen` を select と共通にするため。
  値の直接入力（`input: true`）は、範囲と刻みで値が絞られるので、自由入力の項目を作らない方針の例外として認めた（由来: [Phase 57](archive/phase57-slider/PLAN.md)）
- slider の `width` は、px ならつまみの幅、% なら項目全体の幅にする。つまみだけを割合にすると、ラベルと値の分ではみ出すため。
  置いた場所より広いときは、つまみだけを縮める（由来: [Phase 57](archive/phase57-slider/PLAN.md)）

## 実行とスクリプト

- 初期値に戻すのは `ctx.reset` にした。`ctx.set(id, null)` のように初期値を表す値を渡す案は、
  読んで意味が分かりにくく、選択肢の値とも紛れるので採らなかった（由来: [Phase 35](archive/phase35-ctx-item-state/PLAN.md)）
- 出力は 50ms ごとにまとめて画面に送る。出力の量によらず、画面の更新の回数を抑えるため（由来: [Phase 36](archive/phase36-console-bulk-output/PLAN.md)）
- 行の途中の `\r` は上書きとして、最後の分だけを残す。`\r` で書き直すプログレス表示が、1行に溜まり続けないため（由来: [Phase 36](archive/phase36-console-bulk-output/PLAN.md)）
- `function` の `wait: true` で受け取る出力には上限を付けない。途中で切れると、出力を読んで処理するスクリプトが誤るため（由来: [Phase 36](archive/phase36-console-bulk-output/PLAN.md)）

## 画面とヘルプ

- コンソールの絞り込みは実行ごとに残す。当たる行がある実行は開始・終了の行も出し、どの実行のエラーか分かるようにする。
  開始・プロンプト・終了の行にもレベルを当てて同じ基準で絞る案は、実行の見出しが消えるので採らなかった（由来: [Phase 31](archive/phase31-console-filter-fix/PLAN.md)）
- エラー・警告の件数は、絞り込みで当たる行と同じものを数える。上へ流れたエラーをスクロールせずに知るために残している。
  件数を消す案もあった（由来: [Phase 31](archive/phase31-console-filter-fix/PLAN.md)）
- コンソールの行は React を通さず、DOM に直接足す。足した行の分だけ DOM を触るので、全行の比較もコピーも起きない。
  仮想スクロールは、画面外の行が DOM に無く、選択・コピー・ページ内検索を別に作る必要があるので採らなかった（数万行で足りなくなったときの次の候補）。
  state の配列をリングバッファにする案は、DOM に直接足すなら要らない（由来: [Phase 36](archive/phase36-console-bulk-output/PLAN.md)）
- 残す行は 3 万行。2〜3 万行では画面が止まらず、5 万行では止まった。`content-visibility` はかえって止まりが長くなったので使わない（由来: [Phase 36](archive/phase36-console-bulk-output/PLAN.md)）
- 行は 500 行ずつのブロックに入れ、届いた行は1フレーム 8ms までの分だけ足す。値は計測で決めた。
  どの値も子プロセスの実行は遅くせず、変わるのは画面に出るまでだけ。1通に送る行の上限は、効果がはっきりしなかったので付けない（由来: [Phase 36](archive/phase36-console-bulk-output/PLAN.md)）
- 末尾への追従は、使う人の操作（ホイールを上・↑ / PageUp / Home・スクロールバーをつかむ）でだけやめる。
  位置から推し量る案は、古い行を消したときの位置の変化と見分けられず、Windows で外れた（由来: [Phase 36](archive/phase36-console-bulk-output/PLAN.md)）
- git の表の行に出すのは pull・フォルダ・ターミナル（未取得ならクローン）だけにし、ほかは「…」の一覧に入れる。表を短くするため。
  ページを開く項目は「GitHub で開く」のように開く先の名前で出す（「ブラウザで開く」では何を開くか伝わらない）。
  表は枠を付けない。グループに入れたときに枠が二重になるため（由来: [Phase 40](archive/phase40-git-repos/PLAN.md)）
- git の履歴の図は、親コミットからレーンを割り当てて SVG で描く。React Flow はノード編集向けで、レーンの割り当ても結局自前になるので入れない。
  `gitk`（Mac の git に付いていないことが多い）とサービスのページ（push していないコミットが見えない）も使わない。
  最初の親は、左のレーンが待っているときだけ寄せる（主な線を左に保つ）（由来: [Phase 40](archive/phase40-git-repos/PLAN.md)）
- ヘルプの書き方の例には YAML だけを書き、項目はビルドのときに設定の読み込みで作る（仮想モジュール `virtual:help-items`）。
  YAML と項目を手で両方書くと、ずれても気づけず、2つのファイルの半分が項目だったため。読み込みで診断が出たらビルドを止める。
  わざと誤りを書いた見本（エラーの章）だけは、文言が表示の言語で変わるので項目を手で書く（由来: [Phase 46](archive/phase46-small-fixes/PLAN.md)）
- gallery はタイルの上に見出し（フォルダ名・ファイルの数）をいつも出し、フォルダ名を押すと開く。sounds と見た目と操作を揃えるため。
  キーで出し分ける案と、右上にアイコンだけ置く案は採らなかった（由来: [Phase 46](archive/phase46-small-fixes/PLAN.md)）
- gallery の画像・動画でないファイルには、OS のサムネイル（`createThumbnailFromPath`）を返ったとおりに出し、キーは足さない。作れないときはアプリのアイコンにする。
  Mac は中身を描けない種類でもアイコンを返して縮小画像と見分けられず、Windows は多くの種類で失敗するので、拡張子の表を OS ごとに持つ案は採らない。
  Windows で `app.getFileIcon` の OS のアイコンを出す案も採らない（最大 32px で小さく見え、Windows だけの分かれ道が増える）（由来: [Phase 51](archive/phase51-os-thumbnails/PLAN.md)）
- 確認（項目の `confirm`・git の戻す）は、初期のボタンをキャンセルにする。Enter を押し違えたときに、影響の少ない方になるため。
  画面に重ねるダイアログを自前で出す。ブラウザの `window.confirm` は初期のボタンが OK で変えられない。
  OS のダイアログ（`dialog.showMessageBox`）は、Mac で初期と Esc の両方をキャンセルにすると、どのボタンも選ばれていない見た目になる（由来: [Phase 41](archive/phase41-confirm-dialog/PLAN.md)）
- slider は、つまみを動かしている間は表示だけを変え、`change` の呼び出しと記憶は、離したときとキーで動かしたときに1回だけにする。
  ドラッグ中に JS が何度も呼ばれるのを避けるため（由来: [Phase 57](archive/phase57-slider/PLAN.md)）
- 入力欄つきの slider の縦の揃えは、入力欄に負の margin を付けて文字の行に収める形にする。
  項目の余白を決まった px で減らす形は、文字の行の高さが OS で違うので片方でずれる（由来: [Phase 57](archive/phase57-slider/PLAN.md)）

## Info

- ツールの取り方（`src/main/info/toolVersion.ts`）は Electron に依存させない。アプリを起動せずに同じ判定を動かす
  `scripts/check-tools.mjs` から使い、Claude が Mac・Windows で入れて消して確かめられるようにするため（由来: [Phase 28](archive/phase28-more-builtin-tools/PLAN.md)）
- 組み込みのツールはカテゴリ順（git → 開発用の言語 → スクリプト言語 → docker → ゲームのランチャー → エディタ → AI のアプリ → AI の CLI）に並べる。
  カテゴリ内を名前順にする案は、npm を node の直後に置く例外が要るので採らなかった。
  並びが効くのはヘルプの表だけで、Info は設定の `tools` の順（由来: [Phase 28](archive/phase28-more-builtin-tools/PLAN.md)）
- アプリ（エディタ・AI のアプリ・ゲームのランチャー）は、アプリの「バージョン情報」と同じ値を出す。
  Windows はアンインストール情報を表示名で探し、Mac は `/Applications`・`~/Applications` の順に見て、無ければ Spotlight でバンドル ID から探す。
  アプリは好きな場所に置けるので、置き場所を固定しない。Spotlight だけで探す案は、索引を切った人が `/Applications` のアプリも取れなくなるので採らなかった。
  Antigravity IDE の CLI は元にした VS Code のバージョンを返すので使わない（由来: [Phase 33](archive/phase33-editor-ai-tools/PLAN.md)）
- AI の CLI の名前は、アプリと紛れないよう `-cli` を付ける（`gemini-cli` など）。`claude-code` は製品名のまま（由来: [Phase 33](archive/phase33-editor-ai-tools/PLAN.md)）

## 多言語

## Windows / macOS

## 配布とリリース

- Web サイトを出すのは、リリースの公開時と手動のときだけにする。main に入ったまま、まだ配っていない機能の説明を出さないため（由来: [Phase 29](archive/phase29-github-pages/PLAN.md)）
- リリースノートは `.github/changelog.yaml` を正にし、サイトのページと Release 本文の「主な変更」の両方を作る。
  サイト用に別に書く案（2箇所に書く）と、GitHub の本文を読んで解析する案（0.1.x に無く、書式も揃っていない）は採らなかった。
  書き忘れは、テストと release.yml の確認で止める（由来: [Phase 29](archive/phase29-github-pages/PLAN.md)）
- アプリのアップデートは、インストーラー・dmg を落として開く形にする。electron-updater は採らなかった。
  Mac は ad-hoc 署名なので Squirrel.Mac で入れ替えられず、ポータブル版も対象外で、配布物ごとに仕組みが分かれるため。
  落としたファイルは、API が返す `digest` と照らしてから開く。ポータブル版は Release のページを開くだけにする（由来: [Phase 44](archive/phase44-app-update/PLAN.md)）
- アップデートは自動では確かめず、Info のボタンを押したときだけ確かめる。頼まれていないのに外へつながないため。
  起動時の自動の確認・それを切る設定・ナビの目印は、一度作ってからやめた。
  欄は Info の操作の行の右に小さく置き、ボタンはアイコンだけにする。枠にすると目立ちすぎたため（由来: [Phase 44](archive/phase44-app-update/PLAN.md)）
- 開く前に終了してよいか確かめ、OK なら開いてアプリを終える（Windows・Mac とも）。動いたままだと、インストーラーも
  dmg からの置き換えも「起動中」で断られるため。キャンセルなら終えずに、落としたファイルをフォルダで見せる。
  確認なしで終える案は、ダウンロードの間に忘れたころアプリが消えると落ちたように見えるので採らなかった（由来: [Phase 44](archive/phase44-app-update/PLAN.md)）

## README

- `README.md` は英語、`README.ja.md` は日本語に分け、冒頭で互いにリンクする。海外の読者にも見せたいのと、2つの言語を1つのファイルに書くと長くなるため（由来: [Phase 56](archive/phase56-readme-rework/PLAN.md)）
- README は入口にする。「できること」は機能ごとに1〜2文と画像に、短い YAML を1つ添える。長い例はヘルプとサイトに任せる。
  画像と説明だけにする案（書き方が伝わらない）は採らなかった（由来: [Phase 56](archive/phase56-readme-rework/PLAN.md)）
- リリースの手順は `docs/release.md` に置く。使うのはタグを打てるメンテナーだけなので、PR を出す前に外の人が読む CONTRIBUTING.md には入れない。CONTRIBUTING.md はいまは作らない（由来: [Phase 56](archive/phase56-readme-rework/PLAN.md)）
- セキュリティの英語の詳細は `SECURITY.md` に置き、日本語の説明は `README.ja.md` に残す。SECURITY.md は英語だけなので、移すと日本語の読者向けの説明がなくなるため（由来: [Phase 56](archive/phase56-readme-rework/PLAN.md)）
- スクリーンショット（`docs/images`）は英語の画面だけで撮り、README.ja.md と日本語のサイトも同じ画像を使う。撮るときだけ examples/sample をコピーして英語に訳し、リポジトリのサンプルは変えない。
  言語ごとに撮る案（枚数が2倍になる）と、サンプルを2つの言語で持たせる案（作業が増える）は採らなかった。撮り方は Phase 56 の PLAN.md にある（由来: [Phase 56](archive/phase56-readme-rework/PLAN.md)）

## Web サイト

- 本文の正はアプリのヘルプにし、サイトは章を描いて、トップ・リリースノートなど Web にだけ要るページを外側に足す。
  ヘルプとサイトで構成が分かれると管理が大変なため。ヘルプを MDX にして VitePress / Starlight に載せる案
  （TSX を全部移すことになり、動く見本も扱いにくい）と、Web 用に別の文章を書く案（二重管理）は採らなかった（由来: [Phase 29](archive/phase29-github-pages/PLAN.md)）
- Astro で静的に書き出し、章の本文はブラウザで hydrate する。検索に載り、見本も動くため。
  Vite の SPA は HTML が空になるので採らなかった。依存は root に置き、React を2つにしない（由来: [Phase 29](archive/phase29-github-pages/PLAN.md)）
- JS を小さくするため、サイトのビルドでだけアプリの `icons.ts`・`embed.tsx` を差し替える。アプリは手元で動くので、読み込みの大きさは問題にならない。
  アイコンはヘルプの見本で使う分だけを入れ、使う名前はソースから拾う。lucide の `DynamicIcon`（ビルド時の HTML にアイコンが出ない）と、
  使うアイコンを手で並べる案（見本を足したときに漏れる）は採らなかった（由来: [Phase 29](archive/phase29-github-pages/PLAN.md)）
- 体験ページ（`/try/`）は、アプリの部品（`ItemList`・`InfoPage`・`useConsole`/`Console`）をそのまま描き、`window.launcher` を仮のものにして動かす
  （`getInfo` は仮の値を返し、`onRunEvent` には仮の実行の知らせを流す）。体験用に画面を作り直すと、アプリと見た目がずれるため（由来: [Phase 32](archive/phase32-try-page/PLAN.md)）
- 体験ページでは、暗い背景を敷いて重ねるもの（確認・git の履歴・画像の拡大）を、ブラウザの画面全体ではなくランチャーの枠の中に出す。
  画面全体に出すと、横のチャット（何が起こるかの説明）まで暗くなり、アプリの画面に重なっていることも分かりにくいため。
  部品は `shared/overlay.ts` の `overlayHost()` に出し、サイトは枠に `data-overlay-host` を付けて、背景の `position` を `absolute` にする。
  オーバーレイを足すときは、この2つに加える。ボタンの下に出すメニュー・ツールチップは、押した場所に出るので対象にしない
- 体験ページでは、押したボタンの YAML を自分の吹き出しに出し、説明は「アプリで起こること」だけにする（本文を繰り返さない）。
  ボタンは種類ごとの見本に絞り、select は使わない（体験には複雑なため）（由来: [Phase 32](archive/phase32-try-page/PLAN.md)）
- 言語は、言語メニューで選んだ言語 → ブラウザの第1言語（`ja` なら日本語、それ以外は英語）の順に決め、URL の言語と違えば描く前に同じページへ移す。
  docs の章へのリンクで来た人にも合わせるため、全ページで効かせる（トップだけの案は採らなかった）。自動で決めた言語は記憶しない。
  クローラーは移さない（Googlebot は英語のブラウザとして動き、日本語のページが検索に載りにくくなる）。記憶できないブラウザでも移さない（選んでも戻されるため）（由来: [Phase 42](archive/phase42-site-lang-detect/PLAN.md)）
- ヘルプの章の h3 には、日英で同じ英語の id（kebab-case。YAML のキーがある見出しはキー名）を付け、Web では見出しの横に `#` のリンクを出す。
  体験ページだけでなく SNS などからも見出しへリンクされ、上の言語の移動でも hash が同じ見出しを指すため。
  見出しの文から作る案は、言語で URL が変わり、文を直すとリンクが切れるので採らなかった。深さは h3 まで（由来: [Phase 53](archive/phase53-try-page-fixes/PLAN.md)）
- 体験ページの説明の吹き出しには、フッターに説明の章・見出しへのリンク（「章 › 見出し」）を置き、別のタブで開く。同じタブだとチャット・選んだ OS が消えるため。
  リンクの文字はビルド時に章を描いて取り、見出しを直しても古いまま残らないようにする。どこでも同じ文言にする案（飛ぶ先が分からない）と、
  本文の語をリンクにする案（日英で揃えにくい）は採らなかった（由来: [Phase 53](archive/phase53-try-page-fixes/PLAN.md)）
- site の `.astro` は TS 7.1 の content mapper（`@astrojs/ts-content-mapper`、`--runExternalCode`）で型チェックする。
  パッケージは 0.x なので、困ったら `contentMappers` とフラグを外せば元に戻る（由来: [Phase 54](archive/phase54-typescript-7/PLAN.md)）

## コードの構成

- プロセスの区切り（core / main / preload / renderer）を上に残し、その中を同じ名前の機能のフォルダに分ける。
  機能ごとにプロセスをまたいで置く案（`features/git/{core,main,renderer}/`）は、electron-vite の入口と tsconfig（node 用・web 用）が
  プロセス単位に分かれていて設定が複雑になり、core を Electron から切り離すこともフォルダで守れなくなるので採らなかった（由来: [Phase 47](archive/phase47-folder-structure/PLAN.md)）
- 画面は hook を ViewModel（状態と操作を返す）、コンポーネントを View として扱い、表示・hook・CSS を使う機能のフォルダに一緒に置く。
  厳密な MVVM（ViewModel のクラスと双方向のバインド）と、状態管理のライブラリは入れない（由来: [Phase 47](archive/phase47-folder-structure/PLAN.md)）
- 再 export するだけの `index.ts`（barrel）は作らない（循環参照とビルドの遅さの元になる）。import は相対パスにし、`@core` などの別名は足さない。
  scripts/ が core・main のファイルを直接読み込んでいて、別名を足すとそちらの解決まで設定することになるため（由来: [Phase 47](archive/phase47-folder-structure/PLAN.md)）
- 依存の向きは ESLint の `no-restricted-imports` で見張る（core は electron・main・preload・renderer を、画面は electron・main を読まない）。
  `features/` どうしの依存は縛らない。page は項目を描く組み立て役として、embed・media・git・console をまとめて使う（由来: [Phase 47](archive/phase47-folder-structure/PLAN.md)）
- CSS は機能のフォルダに置き、読み込みは `styles/index.css` に1か所で並べる。並び順が後勝ちの順になっているため（由来: [Phase 47](archive/phase47-folder-structure/PLAN.md)）
- `update/changelog.ts` と `update/update.ts` の `compareVersions` は写しのままにする。changelog.ts は release-notes.mjs から
  Node が型を外して直接読むので、拡張子の無い相対の import が書けない（由来: [Phase 47](archive/phase47-folder-structure/PLAN.md)）

## CI と開発の進め方

- ブランチは GitHub Flow にする。`main` 1本に PR でマージし、リリースはタグで決める（ルールは CLAUDE.md の「ブランチとリリース」）。
  一人で開発していて、リリースはすでにタグで決まり、サイトもリリースのときにしか出さない。そのため「まだ配っていない変更が `main` にある」ことの害は小さい（2026-11-28）
- 作りかけが `main` に入るのは、フェーズの親ブランチで防ぐ。`develop` と `main` の2本を常に置く案（git-flow を軽くした形）は採らなかった。
  2本の同期が要るうえ、Dependabot の向け先と Ruleset も2本分になり、一人の開発には重い（2026-11-28）
- リリースのバージョンは出す直前まで決めないため、`release/0.6` のようにブランチ名にバージョンを入れない。
  出したバージョンの修正は、要るときにタグから切る（2026-11-28）
- リファクタリングは機能のフェーズに混ぜず、別のフェーズにする。差分を見分けやすく、壊れたときに原因を追いやすいため（由来: [Phase 49](archive/phase49-split-large-files/PLAN.md)）
- TypeScript は 6 と 7 を並べて入れ、型チェックだけ 7 で回す。`typescript` は lint（typescript-eslint）が読む 6.0 の API（`@typescript/typescript6`）、
  7 は `@typescript/native`。typescript-eslint の peer が TS 7 を含んだら並べる形をやめる（手順は Phase 54 の「並べる形をやめるとき」）。
  対応を待つ案は、時期が見えないので採らなかった（由来: [Phase 54](archive/phase54-typescript-7/PLAN.md)）

- いまの正（config.md・design.md・knowledge.md）と当時の記録（archive）を分け、記録は要約せずに移す。
  編集しない記録なら古い記述が残っても不整合にならず、要約で情報も落ちない。
  phases.md に追記していく案（覆った決定が積み重なる）と、フォルダを消して git 履歴だけに残す案（遡りにくい）は採らなかった（由来: [Phase 27](archive/phase27-archive-phase-docs/PLAN.md)）
- design.md は、トピックに触れたときに archive から拾って少しずつ育てる。phases.md は作らない
  （索引は README の表、記録は archive、いまの正は design.md なので、同じことを3箇所に書くことになる）（由来: [Phase 27](archive/phase27-archive-phase-docs/PLAN.md)）
