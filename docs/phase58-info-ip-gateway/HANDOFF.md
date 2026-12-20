# Phase 58 HANDOFF（Mac ⇄ Windows）

依頼と回答のやりとり（書き方は /handoff）。新しい依頼は末尾に足す。

## 2026-12-20 21:20 mac → win: Info の IP で、外へ出るアダプターの名前が揃うか

- 状態: 依頼中
- 関連: PLAN.md「方針」

### 依頼

- 背景:
  - Info の IP は `os.networkInterfaces()` のアダプターごとに IPv4 を並べている。
    このフェーズで 169.254.x.x を除くのをやめ、IPv4 が2つ以上あるときは、外へ出るときに OS が選ぶアダプターの行に
    「既定のゲートウェイ」と付けるようにした
  - Windows は、Info の PowerShell（`src/core/info/windows.ts` の `windowsInfoScript`）で
    `Find-NetRoute` の `InterfaceAlias` を取り、`os.networkInterfaces()` のキーと名前で突き合わせる。
    名前が揃わないと印が出ない（Mac では揃うのを確かめた）
- やってほしいこと（PowerShell で。リポジトリのフォルダで動かす）:
  1. 外へ出るアダプターの名前と、かかる時間を見る（192.0.2.1 は文書用のアドレス。経路を調べるだけで通信はしない）

     ```powershell
     Find-NetRoute -RemoteIPAddress '192.0.2.1' | Select-Object -First 1 -ExpandProperty InterfaceAlias
     (Measure-Command { Find-NetRoute -RemoteIPAddress '192.0.2.1' | Out-Null }).TotalMilliseconds
     ```

  2. Node が返すアダプター名と IPv4 を見る

     ```powershell
     node -p "Object.entries(require('os').networkInterfaces()).flatMap(([n,l])=>l.filter(a=>a.family==='IPv4'&&!a.internal).map(a=>n+' = '+a.address)).join('\n')"
     ```

  3. 1 の名前が 2 のキーのどれかと一字一句同じか（日本語の名前・全角半角・空白も含めて）。
     表示が化けて見比べられなければ、両方をファイルに書き出して比べてよい
  4. 169.254.x.x のアダプターがあれば、それが何か（Bluetooth・未接続のイーサネット・vEthernet など）
  5. `phase58/info-ip-gateway` にコードが入っていれば（`src/core/info/parse.ts` に `selectAddresses` があれば）、
     `npm run dev` で起動し、Info の「PC」の枠の IP の行を見る。無ければ 5 は飛ばしてよい
- 返してほしいもの:
  - 1 の名前と時間、2 の出力（IP は末尾を伏せてよい）、3 の結果
  - 4 のアダプターの種類
  - 5 をしたなら、IP の行（印の付き方）。外へ出るアダプターに印が付いたか

### 回答

（受けた側が書く）
