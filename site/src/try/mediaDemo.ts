import { galleryKey, listGallery } from '../../../src/core/gallery'
import type { DirEntry, GalleryOptions, ListDir } from '../../../src/core/gallery'
import type { GalleryFile, GalleryListing, Item } from '../../../src/core/types'

// 体験ページのギャラリー・サウンドのタブ。中身はサンプル案件（examples/sample）の絵と音を
// ビルドで Web に置き、並べ方はアプリと同じ listGallery で決める

/** タブ（ページ ID）ごとの項目と、押したときの吹き出しに出す書き方 */
export const MEDIA_TABS = {
  gallery: {
    item: {
      kind: 'gallery',
      path: 'gallery',
      layout: 'grid',
      size: 160,
      aspect: '1 / 1',
      caption: true,
      sort: 'name',
      subfolders: false
    },
    yaml: '- gallery: gallery'
  },
  sounds: {
    item: { kind: 'sounds', path: 'sounds', sort: 'name', expanded: true },
    yaml: '- sounds: sounds\n  expanded: true'
  }
} as const satisfies Record<string, { item: Item; yaml: string }>

export type MediaTab = keyof typeof MEDIA_TABS

const GALLERY_DIR = '../../../examples/sample/gallery/'
const SOUNDS_DIR = '../../../examples/sample/sounds/'

// フォルダからの相対パス → Web に置いたファイルの URL
const urls = (glob: Record<string, string>, dir: string): Record<string, string> =>
  Object.fromEntries(Object.entries(glob).map(([key, url]) => [key.slice(dir.length), url]))

const IMAGES = urls(
  import.meta.glob('../../../examples/sample/gallery/*.svg', {
    query: '?url',
    import: 'default',
    eager: true
  }),
  GALLERY_DIR
)
const SOUNDS = urls(
  import.meta.glob('../../../examples/sample/sounds/**/*.wav', {
    query: '?url',
    import: 'default',
    eager: true
  }),
  SOUNDS_DIR
)

/** ファイルのパスの一覧から、listGallery に渡すフォルダの読み方を作る */
function listDirOf(paths: string[]): ListDir {
  return async (rel) => {
    const prefix = rel ? `${rel}/` : ''
    const entries = new Map<string, DirEntry>()
    for (const p of paths) {
      if (!p.startsWith(prefix)) continue
      const [name, ...rest] = p.slice(prefix.length).split('/')
      if (!entries.get(name)?.dir) entries.set(name, { name, dir: rest.length > 0, mtime: 0 })
    }
    return [...entries.values()]
  }
}

async function listing(
  id: number,
  files: Record<string, string>,
  options: GalleryOptions
): Promise<GalleryListing> {
  const result = await listGallery(options, listDirOf(Object.keys(files)))
  return 'sections' in result
    ? { id, dir: '', sections: result.sections, truncated: result.truncated, missing: false }
    : { id, dir: '', sections: [], truncated: false, missing: true }
}

/** ギャラリー・サウンドのタブの中身（鍵は galleryKey。どちらもタブの先頭の項目） */
export async function mediaListings(): Promise<Record<string, GalleryListing>> {
  const [gallery, sounds] = await Promise.all([
    listing(0, IMAGES, { sort: 'name', subfolders: false }),
    listing(1, SOUNDS, { sort: 'name', subfolders: true, audio: true })
  ])
  return { [galleryKey('gallery', [0])]: gallery, [galleryKey('sounds', [0])]: sounds }
}

/** Web に置いたファイルの URL（listing の id で絵と音を分ける） */
export function mediaFileUrl(listing: GalleryListing, file: GalleryFile): string {
  return (listing.id === 0 ? IMAGES : SOUNDS)[file.path] ?? ''
}
