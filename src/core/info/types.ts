// Info のページの設定（config.yaml の info）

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
