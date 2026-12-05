# Phase 45 KNOWLEDGE

## Windows での sounds（2026-12-05、Windows 11・表示の拡大率 125%。HANDOFF.md の回答）

- サブフォルダの見出しは `bgm / battle` のように `/` 区切りで出る（listGallery の相対パスは OS によらず `/`）
- wl-file://gallery での配信・長さの読み込み・シークは Mac と同じに動く。名前に日本語と空白がある wav（`クリック 音.wav`）も、一覧・再生・長さとも問題ない
- フォルダ名を押すと、エクスプローラーでそのフォルダ（サブフォルダの項目ならそのサブフォルダ）が開く
- 確かめていないこと: wav 以外の形式（mp3・ogg・m4a・flac・opus・aac）の再生（Windows に ffmpeg が無く、作れなかった）
- 窓の下端に近い sounds で速度の一覧を開くと、一覧の下が窓の外に隠れた（Mac でも同じ）。下に入りきらないときは上に開くよう直した（PLAN.md）
