import { icons } from 'lucide-react'
import { describe, expect, it } from 'vitest'
import { ALERT_ICONS } from '../src/core/embed/alert'
import { defaultIcon } from '../src/core/page/items'
import type { Item } from '../src/core/page/types'
import { examplesOf } from '../scripts/helpItems'
import { itemsOf } from '../src/renderer/src/help/exampleItems'
import * as ja from '../src/renderer/src/help/examples'
import * as en from '../src/renderer/src/help/examples.en'
import { lookupIcon } from '../src/renderer/src/shared/iconNames'
import { helpIconKeys } from './helpIcons'

// サイトに入れるアイコン（ソースから拾ったもの）に、見本で描くアイコンが全部入っているか。
// 漏れると、ビルド時の HTML とブラウザの描画が食い違う

function iconsOf(items: Item[]): string[] {
  return items.flatMap((item) => [
    ...('icon' in item && item.icon !== undefined ? [item.icon] : [defaultIcon(item) ?? '']),
    ...('items' in item ? iconsOf(item.items) : [])
  ])
}

describe('サイトに入れるアイコン', () => {
  it('ヘルプの見本で描くアイコンが全部入っている', () => {
    const keys = new Set(helpIconKeys())
    const used = new Set(
      [...examplesOf(ja), ...examplesOf(en)].flatMap((e) => iconsOf(itemsOf(e))).filter(Boolean)
    )
    expect(used.size).toBeGreaterThan(5)
    const missing = [...used].filter((name) => {
      const icon = lookupIcon(icons, name)
      return !Object.entries(icons).some(([k, v]) => v === icon && keys.has(k))
    })
    expect(missing).toEqual([])
  })

  it('アラートと折りたたみのアイコンが Lucide にあり、全部入っている', () => {
    const keys = new Set(helpIconKeys())
    for (const name of [...Object.values(ALERT_ICONS), 'chevron-right']) {
      const icon = lookupIcon(icons, name)
      expect(icon, name).toBeDefined()
      expect(
        Object.entries(icons).some(([k, v]) => v === icon && keys.has(k)),
        name
      ).toBe(true)
    }
  })
})
