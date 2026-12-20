// Info の設定（config.yaml の info）と、Info ページに出す値の形

export interface InfoTool {
  name: string
  command?: string
  pattern?: string
  /** 同じ名前のツールを Info に出さない（ローカル設定で案件のツールを消すときに書く） */
  hidden?: boolean
}

/** 表示するレジストリの値（Windows だけ） */
export interface InfoRegistry {
  name: string
  /** `HKLM\キー\値の名前`。`\` で終われば既定値 */
  path: string
}

export interface InfoConfig {
  /** 未指定は true として扱う */
  drives?: boolean
  env: string[]
  tools: InfoTool[]
  registry: InfoRegistry[]
}

// Info ページに出す値（メインが集めて画面に渡す）

export interface DriveInfo {
  name: string
  mountPoint: string
  /** ネットワークドライブ（smbfs・nfs など） */
  network: boolean
  /** 取れなかった（応答が無いネットワークドライブなど）ときは undefined */
  totalBytes?: number
  freeBytes?: number
}

export interface GpuInfo {
  model: string
  cores?: string
  /** Metal のバージョン（Mac） */
  metal?: string
  /** ドライバーのバージョン（Windows の表記） */
  driver?: string
  /** GPU メーカーの表記のドライバーのバージョン（NVIDIA） */
  vendorDriver?: string
}

export interface ToolInfo {
  name: string
  /** 見つからない・失敗したときは undefined */
  version?: string
  /** この OS では取れない（Windows だけの組み込みツールなど） */
  unsupported?: boolean
  /** コマンドは成功して出力もあったが、pattern に当たらなかった（pattern の書き間違いを見分ける） */
  mismatch?: boolean
}

/** 刺さっているメモリの内訳（Windows） */
export interface MemoryModules {
  /** 1枚ずつの容量 */
  sizes: number[]
  /** DDR4 など */
  type?: string
  speedMHz?: number
  /** スロットの数（空きを含む） */
  slots?: number
}

export interface LanguageInfo {
  /** OS の表示言語（優先する順） */
  display: string[]
  /** 地域（日付・数値の形式） */
  region: string
  /** Unicode に対応していないプログラム向けの設定（Windows）。codePage はコンソールのもの */
  systemLocale?: { name: string; codePage?: number }
}

export interface AddressInfo {
  /** ネットワーク部品の名前（OS の表記） */
  name: string
  address: string
  /** 外へ出るときに OS が使うネットワーク部品（IPv4 が2つ以上あるときだけ付ける） */
  gateway?: boolean
}

export interface SystemInfo {
  os: { name: string; version: string; build?: string; arch: string }
  language: LanguageInfo
  computerName: string
  userName: string
  cpu: { model: string; cores: number }
  /** totalBytes は OS が使える量（刺さっている合計よりハードウェアの予約分だけ少ない） */
  memory: { totalBytes: number; usedBytes?: number; modules?: MemoryModules }
  gpus: GpuInfo[]
  drives: DriveInfo[]
  /** ネットワーク部品ごとの IPv4 */
  addresses: AddressInfo[]
  env: { name: string; value?: string }[]
  /** Windows だけ（ほかの OS では undefined）。値が無ければ value は undefined */
  registry?: { name: string; path: string; value?: string }[]
  tools: ToolInfo[]
  app: { version: string; electron: string }
  /** 取れなかった項目の説明 */
  problems: string[]
}

export interface Mount {
  device: string
  mountPoint: string
  type: string
  flags: string[]
}

export interface WindowsInfo {
  os?: { name: string; version: string; build?: string }
  gpus: GpuInfo[]
  drives: Omit<DriveInfo, 'totalBytes' | 'freeBytes'>[]
  memoryModules?: MemoryModules
  systemLocale?: LanguageInfo['systemLocale']
  /** 渡したパスの順の値。無ければ undefined */
  registry: (string | undefined)[]
  /** 外へ出るときに使うネットワーク部品の名前 */
  gatewayInterface?: string
}

export interface InfoRow {
  label: string
  value: string
  /** 補足。画面では次の行に控えめに出す */
  sub?: string
  /** コピー用のテキストでは補足を value につなげる（既定は字下げした次の行） */
  subInline?: boolean
}

export interface InfoGroup {
  key: 'pc' | 'os' | 'hardware'
  title: string
  rows: InfoRow[]
}

export type InfoSectionKey = InfoGroup['key'] | 'tools' | 'drives' | 'env' | 'registry'

/** 画面の枠1つ分のコピー用テキスト。lines が空の枠はコピーできない */
export interface InfoSection {
  key: InfoSectionKey
  title: string
  lines: string[]
}
