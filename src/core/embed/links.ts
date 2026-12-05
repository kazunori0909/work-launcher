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

/** 画像などの src を画面で読める URL にする。外部・data: はそのまま */
export function resolveAsset(src: string, baseDir: string): string {
  if (SCHEME.test(src)) return src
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
  if (!url.startsWith(GALLERY_ROOT)) return undefined
  const m = /^(\d+)\/(.+)$/.exec(url.slice(GALLERY_ROOT.length).split(/[?#]/)[0])
  if (!m) return undefined
  const path = projectPath(m[2], '')
  return path ? { id: Number(m[1]), path } : undefined
}

/** ファイルのあるフォルダ（`/` 区切りの相対パス） */
export function dirOf(path: string): string {
  const i = path.lastIndexOf('/')
  return i < 0 ? '' : path.slice(0, i)
}
