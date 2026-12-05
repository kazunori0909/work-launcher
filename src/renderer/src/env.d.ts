/// <reference types="vite/client" />

declare module 'virtual:help-items' {
  import type { Item } from '../../core/page/types'
  /** ヘルプの書き方の例の YAML → 読み込んだ項目（scripts/helpItems.ts が作る） */
  export const HELP_ITEMS: Record<string, Item[]>
}
