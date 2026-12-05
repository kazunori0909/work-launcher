// ギャラリー（gallery・sounds 項目）のフォルダの一覧。フォルダを読む処理はメインから渡す。
// 画面とメインの両方から使うため、node: モジュールに依存させない
import type { GalleryFile, GalleryListing, GallerySection, GallerySort } from './types'

const IMAGE_EXTS = new Set(['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg', 'avif', 'bmp', 'ico'])
const VIDEO_EXTS = new Set(['mp4', 'webm', 'm4v', 'ogv'])
const AUDIO_EXTS = new Set(['wav', 'mp3', 'ogg', 'm4a', 'flac', 'opus', 'aac'])

/** 1つのギャラリーに並べるファイルの上限。超えた分は出さず、truncated にする */
export const GALLERY_LIMIT = 2000

export function mediaOf(name: string): GalleryFile['media'] {
  const ext = name.slice(name.lastIndexOf('.') + 1).toLowerCase()
  if (IMAGE_EXTS.has(ext)) return 'image'
  if (VIDEO_EXTS.has(ext)) return 'video'
  if (AUDIO_EXTS.has(ext)) return 'audio'
  return 'other'
}

/** `*`・`?` だけのワイルドカード。ファイル名に当て、大文字・小文字は区別しない */
export function matchGlob(pattern: string, name: string): boolean {
  const re = pattern
    .split('')
    .map((c) => (c === '*' ? '.*' : c === '?' ? '.' : c.replace(/[.+^${}()|[\]\\]/g, '\\$&')))
    .join('')
  return new RegExp(`^${re}$`, 'i').test(name)
}

export interface DirEntry {
  name: string
  dir: boolean
  /** 更新日時（ミリ秒） */
  mtime: number
}

/** ギャラリーのフォルダからの相対パス（`/` 区切り。空ならそのフォルダ）の中身。無い・読めないときは undefined */
export type ListDir = (rel: string) => Promise<DirEntry[] | undefined>

export interface GalleryOptions {
  /** 出すファイル名のワイルドカード。省略時は画像と動画（audio なら音声） */
  files?: string[]
  sort: GallerySort
  /** サブフォルダも見て、フォルダごとに区切る */
  subfolders: boolean
  /** 省略時に出すのを音声にする（sounds 項目） */
  audio?: boolean
}

const byName = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' })

/**
 * dir の中のファイルを並べる。sections の先頭は dir そのもの、続いてサブフォルダ（名前の順に深さ優先）。
 * 空のサブフォルダは出さない。`.` で始まる名前は飛ばす。dirs は見たフォルダ（相対パス。変更の見張りに使う）
 */
export async function listGallery(
  options: GalleryOptions,
  listDir: ListDir
): Promise<
  { sections: GallerySection[]; truncated: boolean; dirs: string[] } | { dirs: string[] }
> {
  const sections: GallerySection[] = []
  const dirs: string[] = []
  let count = 0
  let truncated = false
  const wanted = (name: string): boolean =>
    options.files
      ? options.files.some((p) => matchGlob(p, name))
      : options.audio
        ? mediaOf(name) === 'audio'
        : mediaOf(name) === 'image' || mediaOf(name) === 'video'

  const visit = async (rel: string): Promise<boolean> => {
    dirs.push(rel)
    const entries = await listDir(rel)
    if (!entries) return false
    const visible = entries.filter((e) => !e.name.startsWith('.'))
    const files: GalleryFile[] = visible
      .filter((e) => !e.dir && wanted(e.name))
      .map((e) => ({
        path: rel ? `${rel}/${e.name}` : e.name,
        name: e.name,
        media: mediaOf(e.name),
        mtime: e.mtime
      }))
    files.sort((a, b) =>
      options.sort === 'date'
        ? b.mtime - a.mtime || byName.compare(a.name, b.name)
        : byName.compare(a.name, b.name)
    )
    const room = GALLERY_LIMIT - count
    if (files.length > room) truncated = true
    const kept = files.slice(0, Math.max(room, 0))
    count += kept.length
    if (rel === '' || kept.length > 0) sections.push({ dir: rel, files: kept })
    if (options.subfolders && !truncated) {
      const subs = visible.filter((e) => e.dir).map((e) => e.name)
      subs.sort(byName.compare)
      for (const sub of subs) await visit(rel ? `${rel}/${sub}` : sub)
    }
    return true
  }

  if (!(await visit(''))) return { dirs }
  return { sections, truncated, dirs }
}

/** 画面とメインで同じギャラリーを指すための鍵（ページ ID と項目の位置の並び） */
export function galleryKey(pageId: string, itemPath: number[]): string {
  return `${pageId}/${itemPath.join('.')}`
}

/** 拡大表示で前後に送れるファイル（画像と動画） */
export function viewableFiles(listing: GalleryListing): GalleryFile[] {
  return listing.sections.flatMap((s) =>
    s.files.filter((f) => f.media === 'image' || f.media === 'video')
  )
}

/** gallery・sounds の見出しに出すフォルダ名（パスの最後の部分） */
export function folderName(path: string): string {
  return path.split(/[\\/]/).filter(Boolean).pop() ?? path
}
