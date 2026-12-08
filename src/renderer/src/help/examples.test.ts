/// <reference types="node" />
import { describe, expect, it } from 'vitest'
import { loadItems } from '../../../core/config/load/testing'
import { examplesOf } from '../../../../scripts/helpItems'
import { itemsOf } from './exampleItems'
import * as ja from './examples'
import { ELEMENT_CHEATS, ITEM_CHEATS, LAYOUT_CHEATS, MEDIA_CHEATS } from './examples'
import type { Cheat, Example } from './examples'
import * as en from './examples.en'
import { ELEMENT_CHEATS_EN, ITEM_CHEATS_EN, LAYOUT_CHEATS_EN, MEDIA_CHEATS_EN } from './examples.en'

const LANGS: [string, Example[]][] = [
  ['ja', examplesOf(ja)],
  ['en', examplesOf(en)]
]

describe.each(LANGS)('ヘルプの書き方の例（%s）', (_, examples) => {
  it.each(examples.map((e) => [e.yaml.split('\n')[0], e] as const))(
    '%s: YAML を読み込むと誤りが無く、見本の項目ができる',
    async (_, example) => {
      const { items, diagnostics } = await loadItems(example.yaml)
      expect(diagnostics).toEqual([])
      expect(items.length).toBeGreaterThan(0)
      expect(itemsOf(example)).toEqual(items)
    }
  )
})

describe('英語のチートシート', () => {
  it('日本語と同じ種類を同じ順に並べる', () => {
    const names = (list: Cheat[]): string[] => list.map((c) => c.name)
    expect(names(ITEM_CHEATS_EN)).toEqual(names(ITEM_CHEATS))
    expect(names(ELEMENT_CHEATS_EN)).toEqual(names(ELEMENT_CHEATS))
    expect(names(LAYOUT_CHEATS_EN)).toEqual(names(LAYOUT_CHEATS))
    expect(names(MEDIA_CHEATS_EN)).toEqual(names(MEDIA_CHEATS))
  })
})
