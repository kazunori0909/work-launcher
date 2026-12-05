// 設定の変数（`${launcherDir}`・`${workDir}`・`${env:NAME}`・`${select:ID}`）の置き換え。
// 画面・サイトからも使うため、node: モジュールに依存させない（パスの解決は variables.ts）

export interface VariableContext {
  /** work.launcher があるフォルダ。設定に書く相対パスの起点 */
  launcherDir: string
  /** 作業フォルダ（cwd を引き継いだ結果）。cwd そのものを展開するときは無い */
  workDir?: string
  env: Record<string, string | undefined>
  /** select の値（ID → 値）。無ければ `${select:ID}` を置き換えずに残す */
  select?: Record<string, string>
}

export interface Expanded {
  value: string
  /** 定義されていなかった環境変数の名前（空文字に置き換えた） */
  missingEnv: string[]
  /** 案件に無い select の ID（空文字に置き換えた） */
  missingSelect: string[]
}

// 先頭の `$` を重ねたものはエスケープ
const VARIABLE = /(\$?)\$\{(launcherDir|workDir|env:([^}]+)|select:([^}]+))\}/g

export function expandVariables(text: string, ctx: VariableContext): Expanded {
  const missingEnv: string[] = []
  const missingSelect: string[] = []
  const replace = (
    match: string,
    escape: string,
    name: string,
    envName?: string,
    selectName?: string
  ): string => {
    if (escape) return match.slice(1)
    if (selectName !== undefined) {
      // cwd・md・style など、選択と時機が合わない所では置き換えずに残す
      if (!ctx.select) return match
      const v = ctx.select[selectName]
      if (v === undefined) missingSelect.push(selectName)
      return v ?? ''
    }
    if (name === 'launcherDir') return ctx.launcherDir
    // cwd の中では作業フォルダがまだ決まっていないので、置き換えずに残す
    if (name === 'workDir') return ctx.workDir ?? match
    const v = ctx.env[envName!]
    if (v === undefined) {
      missingEnv.push(envName!)
      return ''
    }
    return v
  }
  return { value: text.replace(VARIABLE, replace), missingEnv, missingSelect }
}

/** 書かれている変数（`${…}` のまま。エスケープしたものと重なりを除いて、書かれた順） */
export function usedVariables(text: string): string[] {
  const used = [...text.matchAll(VARIABLE)].filter((m) => !m[1]).map((m) => m[0])
  return [...new Set(used)]
}

const SELECT_VARIABLE = /(\$?)\$\{select:([^}]+)\}/g

/**
 * `${select:ID}` だけを置き換える（画面の confirm 用。ほかの変数はそのまま）。
 * 無い ID は空文字にして missing に入れる
 */
export function expandSelect(
  text: string,
  values: Record<string, string>
): { value: string; missing: string[] } {
  const missing: string[] = []
  const value = text.replace(SELECT_VARIABLE, (match, escape: string, name: string) => {
    if (escape) return match.slice(1)
    if (name in values) return values[name]
    missing.push(name)
    return ''
  })
  return { value, missing }
}
