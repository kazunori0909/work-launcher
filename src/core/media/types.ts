// gallery・sounds 項目の並べ方と、メインが読んだフォルダの中身

export const GALLERY_LAYOUTS = ['grid', 'masonry', 'justified'] as const
export type GalleryLayout = (typeof GALLERY_LAYOUTS)[number]
export const GALLERY_SORTS = ['name', 'date'] as const
export type GallerySort = (typeof GALLERY_SORTS)[number]

/** ギャラリーに並べる1ファイル */
export interface GalleryFile {
  /** ギャラリーのフォルダからの相対パス（`/` 区切り） */
  path: string
  name: string
  media: 'image' | 'video' | 'audio' | 'other'
  /** 更新日時（ミリ秒）。画面のキャッシュを捨てるのに使う */
  mtime: number
  /** 画像の幅と高さ（justified のときだけメインが読む。読めなければ無い） */
  width?: number
  height?: number
}

/** ギャラリーの1フォルダ分。dir はギャラリーのフォルダからの相対（空ならそのフォルダ） */
export interface GallerySection {
  dir: string
  files: GalleryFile[]
}

/** メインが読んだギャラリーの中身 */
export interface GalleryListing {
  /** ファイルを配るときの番号（wl-file://gallery/<id>/…） */
  id: number
  /** フォルダの絶対パス */
  dir: string
  sections: GallerySection[]
  /** 上限（GALLERY_LIMIT）を超えて、出していないファイルがある */
  truncated: boolean
  /** フォルダが無い・読めない */
  missing: boolean
}
