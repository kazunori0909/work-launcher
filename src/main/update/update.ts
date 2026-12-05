import { createHash } from 'node:crypto'
import { createWriteStream, existsSync } from 'node:fs'
import { mkdir, rm } from 'node:fs/promises'
import path from 'node:path'
import { app, BrowserWindow, net, shell } from 'electron'
import {
  compareVersions,
  LATEST_RELEASE_API,
  LATEST_RELEASE_PAGE,
  parseLatestRelease,
  pickAsset,
  updateAction
} from '../../core/update/update'
import type {
  LatestRelease,
  ReleaseAsset,
  UpdateState,
  UpdateTarget,
  UpdateView
} from '../../core/update/update'
import { t } from '../../core/i18n'
import { handle, send } from '../ipc'
import { isPortable } from '../config/project'

// アプリのアップデート。新しいバージョンを知らせ、インストーラー・dmg を落として開く
// （決め方は docs/design.md「配布とリリース」）

function target(): UpdateTarget {
  return {
    platform: process.platform,
    // Apple Silicon の Rosetta・Windows on Arm のエミュレーションで動いていても、本来の CPU の配布物を選ぶ
    arch: app.runningUnderARM64Translation ? 'arm64' : process.arch,
    portable: isPortable(process.env)
  }
}

/**
 * いまのバージョン。開発中は LAUNCHER_FAKE_VERSION で古いバージョンのふりができる
 * （新しいバージョンがあるときの動きを、ビルドせずに確かめるため）
 */
function currentVersion(): string {
  const fake = process.env['LAUNCHER_FAKE_VERSION']
  return !app.isPackaged && fake ? fake : app.getVersion()
}

let state: UpdateState = { status: 'idle' }
let latest: LatestRelease | undefined

function view(): UpdateView {
  return { current: currentVersion(), action: updateAction(target()), state }
}

function setState(next: UpdateState): void {
  state = next
  const v = view()
  for (const w of BrowserWindow.getAllWindows()) send(w.webContents, 'update:changed', v)
}

const busy = (): boolean => state.status === 'checking' || state.status === 'downloading'

/** 新しいバージョンを確かめる（Info のボタンを押したときだけ。勝手に外へつながない） */
async function check(): Promise<void> {
  if (busy()) return
  setState({ status: 'checking' })
  try {
    const res = await net.fetch(LATEST_RELEASE_API, {
      headers: { Accept: 'application/vnd.github+json' }
    })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const release = parseLatestRelease(await res.json())
    if (!release) throw new Error(t().update.badResponse)
    latest = release
    setState(
      compareVersions(release.version, currentVersion()) > 0
        ? { status: 'available', version: release.version, page: release.page }
        : { status: 'latest' }
    )
  } catch (e) {
    setState({ status: 'error', message: (e as Error).message })
  }
}

/** 落としながら SHA-256 を取る。進み具合は onProgress（0〜1）で知らせる */
async function download(
  asset: ReleaseAsset,
  dest: string,
  onProgress: (received: number) => void
): Promise<string> {
  const res = await net.fetch(asset.url)
  if (!res.ok || !res.body) throw new Error(`HTTP ${res.status}`)
  const total = Number(res.headers.get('content-length')) || asset.size
  const hash = createHash('sha256')
  const out = createWriteStream(dest)
  let received = 0
  let last = 0
  try {
    const reader = res.body.getReader()
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      hash.update(value)
      if (!out.write(value)) await new Promise<void>((r) => out.once('drain', () => r()))
      received += value.length
      const now = Date.now()
      if (total > 0 && now - last > 200) {
        last = now
        onProgress(Math.min(received / total, 1))
      }
    }
  } finally {
    await new Promise<void>((resolve, reject) =>
      out.end((err?: Error | null) => (err ? reject(err) : resolve()))
    )
  }
  return `sha256:${hash.digest('hex')}`
}

/** 落として digest と照らした配布物（開くのは、画面で終了を確かめてから） */
let downloaded: string | undefined

/** 新しいバージョンを落として照らす（配布物ごとの動きは core/update/update.ts の updateAction） */
async function downloadUpdate(): Promise<{ error?: string; ready?: boolean }> {
  if (state.status !== 'available' || !latest) return {}
  const available = state
  const asset = pickAsset(latest.assets, target())
  // 落とせる配布物が無い・照らす値が無いときは、Release のページで選んでもらう
  if (!asset || !asset.digest) {
    await shell.openExternal(latest.page)
    return {}
  }
  const dir = path.join(app.getPath('temp'), 'WorkLauncher-update')
  const dest = path.join(dir, path.basename(asset.name))
  // 前にキャンセルした分が残っていれば、落とし直さない
  if (downloaded === dest && existsSync(dest)) return { ready: true }
  setState({ ...available, status: 'downloading', received: 0 })
  try {
    // 前に落とした配布物は消す（入れ替えたあとは要らない。マウント中の dmg などは消せなくても続ける）
    await rm(dir, { recursive: true, force: true }).catch(() => undefined)
    await mkdir(dir, { recursive: true })
    const digest = await download(asset, dest, (received) =>
      setState({ ...available, status: 'downloading', received })
    )
    if (digest !== asset.digest.toLowerCase()) {
      await rm(dest, { force: true })
      throw new Error(t().update.digestMismatch)
    }
    downloaded = dest
    return { ready: true }
  } catch (e) {
    return { error: (e as Error).message }
  } finally {
    setState(available)
  }
}

/** 落とした配布物を開いてアプリを終える。open が false なら終えずに、ファイルをフォルダで見せて利用者に任せる */
async function applyUpdate(open: boolean): Promise<{ error?: string }> {
  if (!downloaded) return {}
  if (!open) {
    shell.showItemInFolder(downloaded)
    return {}
  }
  // インストーラーは ShellExecute で起動する（管理者の確認が要る場合も OS が出す）。dmg はマウントして Finder で開く
  const failed = await shell.openPath(downloaded)
  if (failed) return { error: failed }
  // 動いたままだと、インストーラーも dmg からの置き換えも「起動中」で断られるので終える
  app.quit()
  return {}
}

export function registerUpdateHandlers(): void {
  handle('getUpdate', () => view())
  handle('checkUpdate', () => check())
  handle('downloadUpdate', () => downloadUpdate())
  handle('applyUpdate', (_, open) => applyUpdate(open === true))
  handle('openUpdatePage', async () => {
    await shell.openExternal(latest?.page ?? LATEST_RELEASE_PAGE)
  })
}
