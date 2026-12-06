import { galleryKey, listGallery } from '../../../src/core/media/gallery'
import type { DirEntry, ListDir } from '../../../src/core/media/gallery'
import type { Lang } from '../../../src/core/i18n'
import type { GalleryFile, GalleryListing } from '../../../src/core/media/types'
import type { Item } from '../../../src/core/page/types'

// 体験ページのギャラリー・サウンドのタブ。中身はサンプル案件（examples/sample）の絵と音を
// ビルドで Web に置き、並べ方はアプリと同じ listGallery で決める。
// サウンドはサンプルの sample-sounds.yaml と同じ形にし、音は体験の窓に全部が収まる数に絞る

export const MEDIA_TABS = ['gallery', 'sounds'] as const
export type MediaTab = (typeof MEDIA_TABS)[number]

const SAMPLE = '../../../examples/sample/'

/** サンプル案件のフォルダからの相対パス（gallery/01-mountain.svg など） → Web に置いたファイルの URL */
const ASSETS: Record<string, string> = Object.fromEntries(
  Object.entries({
    ...import.meta.glob('../../../examples/sample/gallery/*.svg', {
      query: '?url',
      import: 'default',
      eager: true
    }),
    // サブフォルダの見出し（bgm・bgm / battle・se / ui）が出るように、各フォルダから1つずつ
    ...import.meta.glob(
      [
        '../../../examples/sample/sounds/bgm/01-title.wav',
        '../../../examples/sample/sounds/bgm/battle/boss.wav',
        '../../../examples/sample/sounds/se/ui/click.wav'
      ],
      { query: '?url', import: 'default', eager: true }
    )
  } as Record<string, string>).map(([key, url]) => [key.slice(SAMPLE.length), url])
)

const HEADINGS: Record<Lang, { expanded: string; width: string }> = {
  ja: {
    expanded:
      'サブフォルダはパスの見出しで区切る。expanded で見出しを最初から開いておく（既定は閉じる）',
    width: 'width で幅を決める（50% を2つで横に並ぶ）'
  },
  en: {
    expanded: 'Subfolders get path headings. expanded opens them all at first (closed by default)',
    width: 'width sets the width (two at 50% sit side by side)'
  }
}

/** タブ（ページ ID）の項目と、タブを開いたときの吹き出しに出す書き方 */
export function mediaTab(tab: MediaTab, lang: Lang): { items: Item[]; yaml: string } {
  if (tab === 'gallery') {
    return {
      items: [
        {
          kind: 'gallery',
          path: 'gallery',
          layout: 'grid',
          size: 160,
          aspect: '1 / 1',
          caption: true,
          sort: 'name',
          subfolders: false
        }
      ],
      yaml: '- gallery: gallery'
    }
  }
  const h = HEADINGS[lang]
  return {
    items: [
      { kind: 'heading', text: h.expanded },
      { kind: 'sounds', path: 'sounds', sort: 'name', expanded: true },
      { kind: 'heading', text: h.width },
      { kind: 'sounds', path: 'sounds/bgm', sort: 'name', expanded: false, width: '50%' },
      { kind: 'sounds', path: 'sounds/se', sort: 'name', expanded: false, width: '50%' }
    ],
    yaml: [
      `- heading: ${h.expanded}`,
      '- sounds: sounds',
      '  expanded: true',
      `- heading: ${h.width}`,
      '- sounds: sounds/bgm',
      '  width: 50%',
      '- sounds: sounds/se',
      '  width: 50%'
    ].join('\n')
  }
}

/** dir（サンプル案件からの相対）の中のファイルを、listGallery に渡すフォルダの読み方にする */
function listDirOf(dir: string): ListDir {
  const paths = Object.keys(ASSETS).flatMap((p) =>
    p.startsWith(`${dir}/`) ? [p.slice(dir.length + 1)] : []
  )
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

/** ギャラリー・サウンドのタブの中身（鍵は galleryKey。listing の dir はサンプル案件からの相対） */
export async function mediaListings(): Promise<Record<string, GalleryListing>> {
  const result: Record<string, GalleryListing> = {}
  let id = 0
  for (const tab of MEDIA_TABS) {
    const items = mediaTab(tab, 'ja').items
    for (const [i, item] of items.entries()) {
      if (item.kind !== 'gallery' && item.kind !== 'sounds') continue
      const options =
        item.kind === 'sounds'
          ? { sort: item.sort, subfolders: true, audio: true }
          : { sort: item.sort, subfolders: item.subfolders }
      const listed = await listGallery(options, listDirOf(item.path))
      result[galleryKey(tab, [i])] =
        'sections' in listed
          ? {
              id: id++,
              dir: item.path,
              sections: listed.sections,
              truncated: false,
              missing: false
            }
          : { id: id++, dir: item.path, sections: [], truncated: false, missing: true }
    }
  }
  return result
}

/** Web に置いたファイルの URL */
export function mediaFileUrl(listing: GalleryListing, file: GalleryFile): string {
  return ASSETS[`${listing.dir}/${file.path}`] ?? ''
}

export const isMediaTab = (tab: string): tab is MediaTab =>
  (MEDIA_TABS as readonly string[]).includes(tab)
