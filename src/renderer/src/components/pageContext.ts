import { createContext } from 'react'

/**
 * いま描いているページ（git 項目がメインに頼むときに要る）と、エラーをコンソールに出す関数。
 * gitFetch は scm.git.fetch（秒。0 なら取りに行かない）
 */
export interface PageContextValue {
  pageId?: string
  gitFetch: number
  onError(message: string): void
}

export const PageContext = createContext<PageContextValue>({ gitFetch: 0, onError: () => {} })
