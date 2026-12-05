import { createContext } from 'react'
import type { scmTools } from '../../../../core/git/git'

/**
 * いま描いているページ（git 項目がメインに頼むときに要る）と、エラーをコンソールに出す関数。
 * gitFetch は scm.git.fetch（秒。0 なら取りに行かない）。
 * gitTools は scm.open のうちこの OS で動くもの（index は scm.open での位置）
 */
export interface PageContextValue {
  pageId?: string
  gitFetch: number
  gitTools: GitTool[]
  onError(message: string): void
}

export type GitTool = ReturnType<typeof scmTools>[number]

export const PageContext = createContext<PageContextValue>({
  gitFetch: 0,
  gitTools: [],
  onError: () => {}
})
