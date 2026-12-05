import type { Item } from '../../page/types'

// 設定の読み込みのテストで使う助け（テストからだけ使う）

export { itemsConfig, loadFiles, loadItems, memoryReader, TEST_DIR } from './snippet'

/** 項目のエラーの文言（エラーでなければ false） */
export const errorMessage = (item: Item | undefined): string | false =>
  item?.kind === 'error' && item.message
