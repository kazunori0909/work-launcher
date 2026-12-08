# Phase 52 で確かめたこと

## Windows のレジストリの PATH（2026-12-08、Windows 11 Home 26H2）

- `[Environment]::GetEnvironmentVariable('Path','Machine')` は、REG_EXPAND_SZ の `%SystemRoot%` などを展開して返す
- PowerShell を1つ起こして Machine と User を読むのに約 260ms かかる。Info の取得はその分だけ遅れる
- アプリの PATH から Git のフォルダを外して起動しても（起動したあとに入れたのと同じ状態）、Info のツールには Git のバージョンが出た

## サウンドの見本（2026-12-08、Windows 11 Home 26H2）

サンプル案件の Sounds の9つを run-app で順に鳴らし、鳴らせないもの（`.sounds-failed`）が無く、最後まで鳴って止まる（行の `active` が外れる）ことを確かめた。
かかった時間は、どれも長さとほぼ同じ。

| ファイル     | 長さ   | 鳴り終わるまで |
| ------------ | ------ | -------------- |
| jingle.m4a   | 0.7 秒 | 0.9 秒         |
| 01-title.wav | 5.7 秒 | 5.9 秒         |
| 02-field.mp3 | 4.2 秒 | 4.4 秒         |
| boss.wav     | 2.6 秒 | 2.7 秒         |
| damage.ogg   | 0.3 秒 | 0.2 秒         |
| jump.opus    | 0.2 秒 | 0.3 秒         |
| cancel.aac   | 0.3 秒 | 0.5 秒         |
| click.wav    | 0.0 秒 | 0.2 秒         |
| confirm.flac | 0.2 秒 | 0.3 秒         |

耳で聞いてはいない（自動で鳴らし、再生の始まりと終わりを画面の状態で見た）。
