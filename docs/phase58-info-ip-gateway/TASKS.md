# Phase 58 タスク

- [x] 169.254.x.x を除くのをやめる（`isUsefulIpv4` を消す）
- [x] 外へ出る経路のアダプター名を取る（Windows は `windowsInfoScript`、Mac は `route -n get default`）
- [x] IPv4 が複数あるとき、そのアダプターの行に印を付ける（画面・コピー用のテキスト、ja・en）
- [x] テスト（Mac の route の読み取り・印の付け方）
- [x] docs/config.md の Info の IP の説明を直す（ヘルプは IP の細かい説明を持たないので直さない）
- [ ] Windows の実機で、`InterfaceAlias` が `os.networkInterfaces()` のキーと揃うか確かめる（`/handoff`）

## 共通

- [ ] 実機調査で判明した挙動・制約を KNOWLEDGE.md に記録
- [x] 個人情報チェック（追跡ファイルに実値が混入していないか）
