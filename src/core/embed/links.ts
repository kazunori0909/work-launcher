// 埋め込み（markdown・mdfile・html）のリンク・画像の解決。
// 画面とメインの両方から使うため、node: モジュールに依存させない

/** 案件フォルダ内のファイルを画面に渡すプロトコル。パスは launcherDir からの相対 */
export const FILE_SCHEME = 'wl-file'
const ROOT = `${FILE_SCHEME}://project/`

export type LinkTarget =
  /** スキーム付きの URL。開いてよいかはメインが openSchemes で確かめる（core/open/schemes.ts） */
  | { type: 'external'; url: string }
  /** 案件フォルダ内のファイル（launcherDir からの相対、`/` 区切り） */
  | { type: 'file'; path: string }
  | { type: 'anchor' }

const SCHEME = /^[a-z][a-z\d+.-]+:/i

/** 相対パスの起点にする URL。baseDir は launcherDir からの相対フォルダ（空なら launcherDir） */
function baseUrl(baseDir: string): string {
  const dir = baseDir.split('/').filter(Boolean).map(encodeURIComponent).join('/')
  return dir ? `${ROOT}${dir}/` : ROOT
}

/**
 * md・html のリンクの行き先。相対パスは baseDir 起点、`/` 始まりは launcherDir 起点。
 * 案件フォルダより上を指す `..` は launcherDir で止まる
 */
export function resolveLink(href: string, baseDir: string): LinkTarget {
  if (href.startsWith('#')) return { type: 'anchor' }
  if (SCHEME.test(href)) return { type: 'external', url: href }
  const path = projectPath(href, baseDir)
  return path ? { type: 'file', path } : { type: 'anchor' }
}

/** 相対パスを launcherDir からの相対パスにする。空（フォルダそのもの）なら undefined */
function projectPath(href: string, baseDir: string): string | undefined {
  const url = new URL(href.replaceAll('\\', '/'), baseUrl(baseDir))
  let path: string
  try {
    path = decodeURIComponent(url.pathname)
  } catch {
    path = url.pathname
  }
  return path.replace(/^\/+/, '') || undefined
}

/** スキーム付きの URL か（`https://…`・`data:…`）。Windows のドライブ名（`C:\`）は含めない */
export function isUrl(src: string): boolean {
  return SCHEME.test(src)
}

/** 画像などの src を画面で読める URL にする。外部・data: はそのまま */
export function resolveAsset(src: string, baseDir: string): string {
  if (isUrl(src)) return src
  const path = projectPath(src, baseDir)
  return path ? fileUrl(path) : src
}

export function fileUrl(path: string): string {
  return ROOT + path.split('/').map(encodeURIComponent).join('/')
}

/** fileUrl の逆。プロトコルの外なら undefined */
export function pathFromFileUrl(url: string): string | undefined {
  if (!url.startsWith(ROOT)) return undefined
  return projectPath(url.slice(ROOT.length).split(/[?#]/)[0], '')
}

const GALLERY_ROOT = `${FILE_SCHEME}://gallery/`

/**
 * ギャラリーのファイルを画面で読む URL。id はギャラリーの番号、path はそのフォルダからの相対。
 * 更新日時を付けて、ファイルが変わったら読み直させる
 */
export function galleryFileUrl(id: number, path: string, mtime: number): string {
  return `${GALLERY_ROOT}${id}/${path.split('/').map(encodeURIComponent).join('/')}?v=${Math.round(mtime)}`
}

/** galleryFileUrl の逆。ギャラリーの URL でなければ undefined */
export function galleryPathFromUrl(url: string): { id: number; path: string } | undefined {
  return idAndPath(url, GALLERY_ROOT)
}

/** `<root><番号>/<相対パス>` の番号と相対パス（フォルダより上には出さない） */
function idAndPath(url: string, root: string): { id: number; path: string } | undefined {
  if (!url.startsWith(root)) return undefined
  const m = /^(\d+)\/(.+)$/.exec(url.slice(root.length).split(/[?#]/)[0])
  if (!m) return undefined
  const path = projectPath(m[2], '')
  return path ? { id: Number(m[1]), path } : undefined
}

const THUMB_ROOT = `${FILE_SCHEME}://thumb/`
/** OS のサムネイルの大きさ（px）の下限と上限。キャッシュに乗りやすいよう 64 刻みにする */
const THUMB_MIN = 64
const THUMB_MAX = 1024

/** OS のサムネイルの大きさ（正方形の1辺）。表示の大きさ（画素）を 64 刻みに切り上げ、上限と下限に収める */
export function thumbSize(px: number): number {
  const size = Math.ceil(px / THUMB_MIN) * THUMB_MIN
  return Math.min(THUMB_MAX, Math.max(THUMB_MIN, Number.isFinite(size) ? size : THUMB_MIN))
}

/** ギャラリーのファイルの OS のサムネイルを画面で読む URL。size は thumbSize で揃える */
export function thumbFileUrl(id: number, path: string, mtime: number, size: number): string {
  return `${THUMB_ROOT}${id}/${path.split('/').map(encodeURIComponent).join('/')}?v=${Math.round(mtime)}&s=${thumbSize(size)}`
}

/** thumbFileUrl の逆。サムネイルの URL でなければ undefined */
export function thumbFromUrl(
  url: string
): { id: number; path: string; mtime: number; size: number } | undefined {
  const found = idAndPath(url, THUMB_ROOT)
  if (!found) return undefined
  const query = new URLSearchParams(url.split('#')[0].split('?')[1] ?? '')
  return {
    ...found,
    mtime: Number(query.get('v')) || 0,
    size: thumbSize(Number(query.get('s')))
  }
}

const IMAGE_ROOT = `${FILE_SCHEME}://image/`

/** image 項目のファイルを画面で読む URL。更新日時を付けて、ファイルが変わったら読み直させる */
export function imageFileUrl(id: number, mtime: number): string {
  return `${IMAGE_ROOT}${id}?v=${Math.round(mtime)}`
}

/** imageFileUrl の逆（番号）。image の URL でなければ undefined */
export function imageIdFromUrl(url: string): number | undefined {
  if (!url.startsWith(IMAGE_ROOT)) return undefined
  const m = /^(\d+)(?:[?#]|$)/.exec(url.slice(IMAGE_ROOT.length))
  return m ? Number(m[1]) : undefined
}

/** ファイルのあるフォルダ（`/` 区切りの相対パス） */
export function dirOf(path: string): string {
  const i = path.lastIndexOf('/')
  return i < 0 ? '' : path.slice(0, i)
}
