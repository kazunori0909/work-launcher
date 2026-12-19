# Phase 57 KNOWLEDGE（実機で確かめた挙動）

## 文字の行と入力欄の高さ（2026-12-19）

- 同じ CSS で、文字の行の高さは Mac 21px・Windows 18px、数値の入力欄（上下の余白 4px・枠 1px）は Mac 27px・Windows 28px
- 決めた px の余白で高さを合わせると、片方の OS でずれる。入力欄を負の margin で文字の行に収める形なら両方で揃う（項目の高さは Mac 39px・Windows 36px）
  （→ HANDOFF.md の「win → mac: スライダーの入力欄の縦のずれの修正の確認」）

## 数値の入力欄の増減ボタン（2026-12-19）

- Windows の Chromium では、増減ボタン（▲▼）はフォーカスがあるときだけ出る。Mac はホバーでも出る
- 入力欄の幅は、ボタンが出たときでも2桁が隠れない（Mac・Windows で確かめた）
