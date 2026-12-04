// アプリのアップデート。GitHub の releases/latest の応答から、新しいバージョンと落とす配布物を選ぶ。
// 画面とメインの両方から使うため、型と純粋な関数だけを置く（→ docs/phase44-app-update/PLAN.md）

/** 最新のリリースを読む API（下書き・プレリリースは返らない） */
export const LATEST_RELEASE_API =
  'https://api.github.com/repos/kazunori0909/work-launcher/releases/latest'

/** 最新のリリースのページ（確かめる前・確かめられなかったときに開く） */
export const LATEST_RELEASE_PAGE = 'https://github.com/kazunori0909/work-launcher/releases/latest'

export interface ReleaseAsset {
  name: string
  url: string
  /** `sha256:<16進>`。古いリリースには無い */
  digest?: string
  size: number
}

export interface LatestRelease {
  /** `v` を外したバージョン */
  version: string
  /** Release のページ */
  page: string
  assets: ReleaseAsset[]
}

const str = (v: unknown): string | undefined => (typeof v === 'string' ? v : undefined)

/** releases/latest の応答を読む。形が違えば undefined */
export function parseLatestRelease(raw: unknown): LatestRelease | undefined {
  if (typeof raw !== 'object' || raw === null) return undefined
  const r = raw as Record<string, unknown>
  const tag = str(r.tag_name)
  const page = str(r.html_url)
  if (!tag || !page || !parseVersion(tag)) return undefined
  const assets = (Array.isArray(r.assets) ? r.assets : []).flatMap((a): ReleaseAsset[] => {
    if (typeof a !== 'object' || a === null) return []
    const o = a as Record<string, unknown>
    const name = str(o.name)
    const url = str(o.browser_download_url)
    if (!name || !url) return []
    return [{ name, url, digest: str(o.digest), size: typeof o.size === 'number' ? o.size : 0 }]
  })
  return { version: tag.replace(/^v/, ''), page, assets }
}

type Parsed = { core: number[]; pre: string[] }

function parseVersion(v: string): Parsed | undefined {
  const m = /^v?(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?(?:\+.*)?$/.exec(v.trim())
  if (!m) return undefined
  return { core: [m[1], m[2], m[3]].map(Number), pre: m[4] ? m[4].split('.') : [] }
}

/** semver の順で比べる（a が新しければ正）。読めないバージョンは同じとみなす */
export function compareVersions(a: string, b: string): number {
  const x = parseVersion(a)
  const y = parseVersion(b)
  if (!x || !y) return 0
  for (let i = 0; i < 3; i++) if (x.core[i] !== y.core[i]) return x.core[i] - y.core[i]
  // プレリリースの付いたものは、付いていないものより古い
  if (x.pre.length === 0 || y.pre.length === 0) return y.pre.length - x.pre.length
  for (let i = 0; i < Math.max(x.pre.length, y.pre.length); i++) {
    const p = x.pre[i]
    const q = y.pre[i]
    if (p === undefined) return -1
    if (q === undefined) return 1
    if (p === q) continue
    const pn = /^\d+$/.test(p)
    const qn = /^\d+$/.test(q)
    if (pn && qn) return Number(p) - Number(q)
    if (pn !== qn) return pn ? -1 : 1
    return p < q ? -1 : 1
  }
  return 0
}

/** どの配布物で動いているか */
export interface UpdateTarget {
  platform: NodeJS.Platform
  /** OS の CPU（Rosetta・x64 のエミュレーションで動いていても、本来の CPU） */
  arch: string
  portable: boolean
}

/** 新しいバージョンがあるときにすること */
export type UpdateAction =
  /** インストーラーを落として起動し、アプリを終える */
  | 'install'
  /** dmg を落として開き、アプリを終える（置き換えは利用者がドラッグで） */
  | 'open'
  /** Release のページを開くだけ */
  | 'page'

export const updateAction = (target: UpdateTarget): UpdateAction =>
  target.portable
    ? 'page'
    : target.platform === 'win32'
      ? 'install'
      : target.platform === 'darwin'
        ? 'open'
        : 'page'

/**
 * 落とす配布物（名前は electron-builder.yml と release.yml で決めている）。
 * 合うものが無ければ undefined（Release のページを開く）
 */
export function pickAsset(assets: ReleaseAsset[], target: UpdateTarget): ReleaseAsset | undefined {
  const action = updateAction(target)
  if (action === 'install') {
    return assets.find((a) => a.name.endsWith(`-win-${target.arch}-setup.exe`))
  }
  if (action === 'open') {
    return assets.find((a) => a.name.endsWith(`-${target.arch}.dmg`) && a.name.includes('-mac-'))
  }
  return undefined
}

/** 画面に見せるアップデートの状態 */
export type UpdateState =
  | { status: 'idle' }
  | { status: 'checking' }
  | { status: 'latest' }
  /** 確かめられなかった（オフライン・レート制限など） */
  | { status: 'error'; message: string }
  | { status: 'available'; version: string; page: string }
  /** received は落とし終えた割合（0〜1。大きさが分からなければ undefined） */
  | { status: 'downloading'; version: string; page: string; received?: number }

export interface UpdateView {
  current: string
  action: UpdateAction
  state: UpdateState
}
