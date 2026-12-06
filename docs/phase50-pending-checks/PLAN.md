# Phase 50: 確認の消化

## 課題

「次に扱う候補」に、実機で確かめるだけの項目がたまっている。確かめて、問題が無ければ消し、問題があれば直す。

- sounds で wav 以外の形式（mp3・ogg・m4a・flac・opus・aac）が鳴るか（→ archive/phase45）
- git の履歴のダイアログがダークテーマで崩れないか（→ archive/phase40）
- Steam の入っていない Windows で、Info の steam が「未インストール」と出るか（→ archive/phase21）

## 方針

- Mac で確かめられるもの（sounds・ダークテーマ）は run-app で実機を動かして確かめる
- Windows の Steam は `/handoff` で頼む。Phase 21 では Steam の無い PC が無かったので、確かめ方も一緒に決める
- 確かめた挙動は KNOWLEDGE.md に書く。不具合が見つかれば同じフェーズで直す
- antigravity の更新のあとのキー（→ archive/phase33）は、更新が来たときにしか確かめられないので扱わない

## 決定事項ログ

### 2026-12-06: 確認系の候補をまとめて1つのフェーズにする

- 「次に扱う候補」の確認系のうち、いま確かめられる3件をこのフェーズで扱う
- 理由: 1件ずつでは小さく、確かめた結果で直しが要るかが決まるため、まとめて進める

### 2026-12-06: wav 以外の形式の見本をサンプルの sounds に置く

- `examples/sample/sounds/formats/` に、同じ短い音を wav 以外の形式で1つずつ置く
- 理由: 一度きりの確認で終わらせず、サンプルを開けば毎回確かめられ、書き方の例にもなる
- 体験ページはサンプルの wav を名前で3つだけ使うので、足しても影響しない

### 2026-12-06: sounds の残り（mp3・ogg・opus と見本）は別の機会にする

- 見本を作るのに ffmpeg が要り、いまは入れない。m4a・aac・flac の確認までで止める
- 「次に扱う候補」の sounds の行を、残りの内容に書き換えて戻す

### 2026-12-06: いま作れる形式の見本だけ、先にサンプルに置く

- `examples/sample/sounds/formats/` に、`jingle.wav` を書き出した m4a・aac・flac を置く（macOS の `afconvert` で作れる）
- mp3・ogg・opus は ffmpeg が要るので、別の機会に足す
