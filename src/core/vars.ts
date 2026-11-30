import type { Diagnostic, Project } from './types'
import { t } from './i18n'

// `${var:名前}` の置き換え（仕様は docs/config.md 4章）。vars は設定で決まる値なので、
// 合成のあとに設定のすべての文字列で一度だけ置き換える。ほかの変数（`${env:…}` など）は値の中に書いてもよく、
// それはいつもどおり使う所で置き換わる

const VAR = /(\$?)\$\{var:([^}]+)\}/g

/** 文字列の `${var:名前}` を置き換える。`$${var:名前}` は `${var:名前}` にして残す */
export function expandVars(
  text: string,
  vars: Record<string, string>,
  missing: Set<string>
): string {
  return text.replace(VAR, (match, escape: string, name: string) => {
    if (escape) return match.slice(1)
    const v = vars[name]
    if (v === undefined) {
      missing.add(name)
      return ''
    }
    return v
  })
}

function walk(value: unknown, f: (s: string) => string): unknown {
  if (typeof value === 'string') return f(value)
  if (Array.isArray(value)) return value.map((v) => walk(v, f))
  if (typeof value === 'object' && value !== null) {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, walk(v, f)]))
  }
  return value
}

/** 設定のすべての文字列で `${var:名前}` を置き換える。無い名前は空文字にして警告を積む */
export function applyVars(project: Project, diagnostics: Diagnostic[], file: string): Project {
  const missing = new Set<string>()
  const { vars = {}, ...rest } = project
  const expanded = walk(rest, (s) => expandVars(s, vars, missing)) as Omit<Project, 'vars'>
  for (const name of missing) {
    diagnostics.push({ level: 'warning', file, message: t().load.varMissing(name) })
  }
  return { ...expanded, vars }
}
