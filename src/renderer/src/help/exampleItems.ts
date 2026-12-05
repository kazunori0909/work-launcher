import { HELP_ITEMS } from 'virtual:help-items'
import type { Item } from '../../../core/page/types'
import type { Example } from './examples'

/** 書き方の例の項目。手で書いたものが無ければ、YAML をビルドのときに読み込んだもの（→ scripts/helpItems.ts） */
export const itemsOf = (example: Example): Item[] => example.items ?? HELP_ITEMS[example.yaml] ?? []
