import { fileURLToPath } from 'node:url'
import { runnerImport } from 'vite'
import type { Plugin } from 'vite'
import type * as Examples from '../src/renderer/src/help/examples'
import type * as Snippet from '../src/core/config/load/snippet'
import type { Example } from '../src/renderer/src/help/examples'
import type { Item } from '../src/core/page/types'

// ヘルプの書き方の例（examples.ts・examples.en.ts）の YAML を、ビルドのときに設定の読み込みで項目にする。
// 画面は仮想モジュール virtual:help-items（YAML の文字列 → 項目）から引く（→ src/renderer/src/help/exampleItems.ts）。
// アプリ（electron.vite.config.ts）・サイト（site/astro.config.mjs）・テスト（vitest.config.ts）で使う

const ID = 'virtual:help-items'
const file = (p: string): string => fileURLToPath(new URL(`../${p}`, import.meta.url))
const SOURCES = [
  file('src/renderer/src/help/examples.ts'),
  file('src/renderer/src/help/examples.en.ts')
]

/** 例のモジュールが書き出している見本を全部（チートシートの more も） */
export function examplesOf(mod: Record<string, unknown>): Example[] {
  const out: Example[] = []
  for (const value of Object.values(mod)) {
    if (Array.isArray(value)) {
      for (const c of value as typeof Examples.ITEM_CHEATS) out.push(c, ...(c.more ?? []))
    } else if (value && typeof value === 'object') {
      out.push(...(Object.values(value) as Example[]))
    }
  }
  return out.filter((e) => typeof e?.yaml === 'string')
}

/** 毎回読み直す（開発中に例を書き換えたときも、作り直した項目を出す） */
async function load<T>(path: string): Promise<T> {
  const { module } = await runnerImport<T>(path, { configFile: false, logLevel: 'silent' })
  return module
}

/** YAML → 項目。読み込みで診断が出た例があれば、ビルドを止める */
export async function helpItemsMap(): Promise<Record<string, Item[]>> {
  const { loadItems } = await load<typeof Snippet>(file('src/core/config/load/snippet.ts'))
  const map: Record<string, Item[]> = {}
  for (const source of SOURCES) {
    for (const { yaml } of examplesOf(await load(source))) {
      if (yaml in map) continue
      const { items, diagnostics } = await loadItems(yaml)
      if (diagnostics.length > 0) {
        const messages = diagnostics.map((d) => d.message).join(' / ')
        throw new Error(`${source}: 書き方の例の YAML に誤りがあります: ${messages}\n${yaml}`)
      }
      map[yaml] = items
    }
  }
  return map
}

export function helpItems(): Plugin {
  return {
    name: 'help-items',
    resolveId: (source) => (source === ID ? `\0${ID}` : null),
    async load(id) {
      if (id !== `\0${ID}`) return null
      for (const source of SOURCES) this.addWatchFile(source)
      return `export const HELP_ITEMS = ${JSON.stringify(await helpItemsMap())}\n`
    }
  }
}
