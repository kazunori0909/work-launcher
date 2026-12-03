import { createContext } from 'react'
import { DEFAULT_OPEN_SCHEMES } from '../../../core/schemes'
import type { GalleryListing, MarkdownFile } from '../../../core/types'

export interface EmbedContextValue {
  /** mdfile に書いたパスごとの中身 */
  mdfiles: Record<string, MarkdownFile>
  /** gallery 項目の中身（鍵は galleryKey） */
  galleries: Record<string, GalleryListing>
  /** md・html のリンクを押したとき。baseDir は相対パスの起点（launcherDir からの相対フォルダ） */
  onLink(href: string, baseDir: string): void
  /** リンクとして残すスキーム（config.yaml の openSchemes。省略時は既定） */
  openSchemes: readonly string[]
}

export const EmbedContext = createContext<EmbedContextValue>({
  mdfiles: {},
  galleries: {},
  onLink: () => {},
  openSchemes: DEFAULT_OPEN_SCHEMES
})
