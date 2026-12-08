import { nativeImage } from 'electron'

/** 覚えておくサムネイルの数。超えたら古く使ったものから捨てる */
const CACHE_LIMIT = 500

/** 鍵は「絶対パス・更新日時・大きさ」。作っている途中のものも入れ、同じものを重ねて作らない */
const cache = new Map<string, Promise<Buffer | undefined>>()

/**
 * OS のサムネイル（PNG）。作れなければ undefined（ファイルが無い・Linux など）。
 * 中身を描けない種類は、Mac は Finder のアイコンを返し、Windows は失敗する（→ docs/phase51-os-thumbnails/KNOWLEDGE.md）
 */
export function osThumbnail(
  file: string,
  mtime: number,
  size: number
): Promise<Buffer | undefined> {
  const key = `${file}\0${mtime}\0${size}`
  const hit = cache.get(key)
  if (hit) {
    // 使ったものを後ろに回す（Map は入れた順に並ぶ）
    cache.delete(key)
    cache.set(key, hit)
    return hit
  }
  const made = create(file, size)
  cache.set(key, made)
  // 作れなかったものは覚えない（ファイルが後から置かれることがある）
  void made.then((png) => !png && cache.get(key) === made && cache.delete(key))
  while (cache.size > CACHE_LIMIT) cache.delete(cache.keys().next().value as string)
  return made
}

async function create(file: string, size: number): Promise<Buffer | undefined> {
  if (process.platform !== 'darwin' && process.platform !== 'win32') return undefined
  try {
    const image = await nativeImage.createThumbnailFromPath(file, { width: size, height: size })
    return image.isEmpty() ? undefined : image.toPNG()
  } catch {
    return undefined
  }
}
