import { createContext } from 'react'

/** いま描いているページ（git 項目がメインに頼むときに要る）と、エラーをコンソールに出す関数 */
export interface PageContextValue {
  pageId?: string
  onError(message: string): void
}

export const PageContext = createContext<PageContextValue>({ onError: () => {} })
