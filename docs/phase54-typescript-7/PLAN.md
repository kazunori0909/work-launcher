# Phase 54: TypeScript 7

## 課題

- TypeScript 7.1 の正式版が出た（2026-12。いまは 7.1.2）。6.0.3 から上げたい
- 7.1.2 では型チェックが直さずに通り、6.0.3 より速い（node・web・site の3つ合わせて約4.9秒 → 約0.6秒）。
  7.1 の破壊的変更（分配される条件型を厳しく見る・DOM の型）にも引っかからない。tsconfig も直さなくてよい
- ただし `typescript` を 7 に置き換えると lint が動かない。typescript-eslint 8.76 の peer は `typescript <6.1.0` のままで、
  TS 7 には typescript-eslint が使う JS API（`import ts from 'typescript'`）も無い
- typescript-eslint#12803（2026-11 にマージ）は、TS 7 への置き換えではない。型情報を使う lint を試しに TS 7 で動かす仕組み
  （`projectService.EXPERIMENTAL_backend: 'tsgo'`）で、`typescript` に 6.0 を、`@typescript/native` に 7 を入れる前提。
  いまの lint は型情報を使わないので関係しない
- このリポジトリで `typescript` を読むのは typescript-eslint だけ（`@electron-toolkit/eslint-config-ts` から）。vite・vitest・Astro は読まない

## 方針

- TypeScript の案内（7.0 の発表の「Running side-by-side with TypeScript 6.0」）どおり、6 と 7 を並べる
  - `typescript` は `npm:@typescript/typescript6`（6.0 の API。lint が読む）
  - `@typescript/native` は `npm:typescript@~7.1`（型チェックに使う）。名前は TS の案内と typescript-eslint#12803 にそろえる
- `typecheck:*` は `node node_modules/@typescript/native/bin/tsc` で呼ぶ。`@typescript/typescript6` が連れてくる
  `@typescript/old`（中身は typescript 6）も `tsc` を持ち、`node_modules/.bin/tsc` がどちらを指すかは入れ方で変わるため
- site の `.astro` も型チェックする。7.1 の content mapper（`@astrojs/ts-content-mapper`）を `site/tsconfig.json` の
  `contentMappers` に足し、`typecheck:site` に `--runExternalCode` を付ける
  - Astro の型（`astro/client`。画像の import が `ImageMetadata` になる）は `site/src/env.d.ts` で読む。
    `site/.astro/types.d.ts` も読んでいるが、`astro sync` で作られ git に無いので、CI では無い（無いと画像の import が `string` になり落ちた）
- 3本の typecheck のスクリプトはまとめない（合わせて約1秒で、分けたままでも困らない）
- ES2026 の API（`Map.getOrInsertComputed` など）には書き換えない。使えるのは site の1か所だけで、ブラウザの対応がそろっていない

### 並べる形をやめるとき

typescript-eslint の peer が `typescript` 7 を含むようになったら、並べる形をやめる。依存を更新するときに peer を見る
（`npm view typescript-eslint peerDependencies`）。やめるときの作業:

- `typescript` を `~7.x` に戻し、`@typescript/native` を消す
- `typecheck:*` を `tsc` に戻す
- `@electron-toolkit/eslint-config-ts` が連れてくる typescript-eslint が対応のバージョンになっているか見る

## 決定事項ログ

### 2026-12-18: 6 と 7 を並べ、型チェックだけ 7 で回す

- 置き換えは typescript-eslint が peer で TS 7 を認めるまでできず、その時期は見えない。並べる形は TypeScript の案内で、
  typescript-eslint を例に挙げている。型チェックが速くなり、content mapper で `.astro` も見られる
- 採らなかった案: typescript-eslint の対応を待つ（はじめはこれにしたが、#12803 を対応そのものと読み違えていた。
  #12803 も並べる前提だった）

### 2026-12-18: `.astro` を content mapper で型チェックする

- `@astrojs/ts-content-mapper` 0.2.1 で、site の `.astro` 8ファイルが型チェックに入り、わざと入れた型の誤りも正しい行で出た。
  パッケージはまだ 0.x。困ったら `contentMappers` と `--runExternalCode` を外せば元に戻る
