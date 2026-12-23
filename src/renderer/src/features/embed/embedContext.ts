import { createContext } from 'react'
import { DEFAULT_OPEN_SCHEMES } from '../../../../core/open/schemes'
import { galleryFileUrl, thumbFileUrl } from '../../../../core/embed/links'
import type { GalleryFile, GalleryListing, ImageFile } from '../../../../core/media/types'
import type { MarkdownFile } from '../../../../core/config/types'

export interface EmbedContextValue {
  /** いまのページの、mdfile に書いたパスごとの中身 */
  mdfiles: Record<string, MarkdownFile>
  /** いまのページの、image に書いたパスごとのファイル（ヘルプの見本・体験ページでは空） */
  images: Record<string, ImageFile>
  /** gallery 項目の中身（鍵は galleryKey） */
  galleries: Record<string, GalleryListing>
  /** gallery・sounds のファイルの URL（アプリは wl-file://gallery。体験ページは Web に置いたファイル） */
  fileUrl(listing: GalleryListing, file: GalleryFile): string
  /** gallery の画像・動画でないファイルの OS のサムネイルの URL（size は1辺の画素）。無ければアイコンを出す */
  thumbUrl?(listing: GalleryListing, file: GalleryFile, size: number): string
  /** md・html のリンクを押したとき。baseDir は相対パスの起点（launcherDir からの相対フォルダ） */
  onLink(href: string, baseDir: string): void
  /** リンクとして残すスキーム（config.yaml の openSchemes。省略時は既定） */
  openSchemes: readonly string[]
}

export const EmbedContext = createContext<EmbedContextValue>({
  mdfiles: {},
  images: {},
  galleries: {},
  fileUrl: defaultFileUrl,
  onLink: () => {},
  openSchemes: DEFAULT_OPEN_SCHEMES
})

/** アプリでの gallery・sounds のファイルの URL */
export function defaultFileUrl(listing: GalleryListing, file: GalleryFile): string {
  return galleryFileUrl(listing.id, file.path, file.mtime)
}

/** アプリでの gallery の OS のサムネイルの URL */
export function defaultThumbUrl(listing: GalleryListing, file: GalleryFile, size: number): string {
  return thumbFileUrl(listing.id, file.path, file.mtime, size)
}
