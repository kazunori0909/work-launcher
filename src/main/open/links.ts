import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { net, protocol } from 'electron'
import type { Session } from 'electron'
import { galleryKey } from '../../core/media/gallery'
import { asItemPath, asString } from '../../core/ipc/args'
import {
  FILE_SCHEME,
  galleryPathFromUrl,
  imageIdFromUrl,
  pathFromFileUrl,
  resolveLink,
  thumbFromUrl
} from '../../core/embed/links'
import { assertNever } from '../../core/shared/assertNever'
import type { ProjectView } from '../../core/config/types'
import { openAbsolute, openExternal } from './open'
import { osThumbnail } from '../media/thumbnail'
import { handle } from '../ipc'
import type { ViewOf } from '../config/project'
import { t } from '../../core/i18n'

/** app の ready より前に呼ぶ */
export function registerFileScheme(): void {
  protocol.registerSchemesAsPrivileged([
    // stream は動画を途中から読む（Range）ために要る
    {
      scheme: FILE_SCHEME,
      privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true }
    }
  ])
}

/**
 * md・html の画像と、image・gallery 項目のファイル（と、gallery の OS のサムネイル）を画面に渡す。返すのは案件フォルダの中と、
 * image 項目に書いたファイル、gallery 項目に書いたフォルダの中だけ
 * （フォルダのパスはそのフォルダからの相対で受け取り、`..` で外に出られないようにしてある）。
 * ウィンドウごとのセッションに登録する
 */
export function handleFileScheme(ses: Session, currentView: () => ProjectView | undefined): void {
  ses.protocol.handle(FILE_SCHEME, (request) => {
    const view = currentView()
    const imageId = imageIdFromUrl(request.url)
    if (imageId !== undefined) {
      const image = Object.values(view?.images ?? {})
        .flatMap((files) => Object.values(files))
        .find((i) => i.id === imageId)
      if (!image) return new Response(null, { status: 404 })
      return sendFile(image.file, request)
    }
    const thumb = thumbFromUrl(request.url)
    if (thumb) {
      const dir = Object.values(view?.galleries ?? {}).find((g) => g.id === thumb.id)?.dir
      const abs = dir && inside(dir, thumb.path)
      if (!abs) return new Response(null, { status: dir ? 403 : 404 })
      return sendThumbnail(abs, thumb.mtime, thumb.size)
    }
    const gallery = galleryPathFromUrl(request.url)
    const root = gallery
      ? Object.values(view?.galleries ?? {}).find((g) => g.id === gallery.id)?.dir
      : view?.launcherDir
    const rel = gallery ? gallery.path : pathFromFileUrl(request.url)
    if (!root || !rel) return new Response(null, { status: 404 })
    const abs = inside(root, rel)
    if (!abs) return new Response(null, { status: 403 })
    return sendFile(abs, request)
  })
}

/** root からの相対パスを絶対パスにする。root の外に出るなら undefined */
function inside(root: string, rel: string): string | undefined {
  const abs = path.resolve(root, rel)
  return abs.startsWith(path.join(root, path.sep)) ? abs : undefined
}

/** OS のサムネイルを返す。作れなければ 404（画面はアイコンにする） */
async function sendThumbnail(abs: string, mtime: number, size: number): Promise<Response> {
  const png = await osThumbnail(abs, mtime, size)
  if (!png) return new Response(null, { status: 404 })
  return new Response(new Uint8Array(png), { headers: { 'content-type': 'image/png' } })
}

/** ファイルを返す。動画の Range をそのまま渡す */
function sendFile(abs: string, request: Request): Promise<Response> {
  return net
    .fetch(pathToFileURL(abs).toString(), { headers: request.headers })
    .catch(() => new Response(null, { status: 404 }))
}

/** md・html のリンクを開く。外部 URL は openSchemes で確かめて開き、ファイルは OS の既定アプリ */
export function registerLinkHandlers(viewOf: ViewOf): void {
  handle('openLink', async (e, hrefArg, baseDirArg) => {
    const href = asString(hrefArg)
    const baseDir = asString(baseDirArg)
    if (href === undefined || baseDir === undefined) return { error: t().open.badLink }
    const target = resolveLink(href, baseDir)
    const view = viewOf(e.sender)
    switch (target.type) {
      case 'external':
        return openExternal(target.url, view?.project?.openSchemes)
      // md のリンクは launcherDir 起点（resolveLink が launcherDir からの相対にしてある）
      case 'file':
        if (!view?.launcherDir) return { error: t().noProject }
        return openAbsolute(path.join(view.launcherDir, target.path))
      // ページ内のリンクは画面で動かす
      case 'anchor':
        return {}
      default:
        return assertNever(target)
    }
  })

  handle('galleryOpen', async (e, pageIdArg, pathArg, fileArg) => {
    const pageId = asString(pageIdArg)
    const itemPath = asItemPath(pathArg)
    const file = asString(fileArg)
    if (pageId === undefined || itemPath === undefined || file === undefined) {
      return { error: t().run.itemNotFound }
    }
    const dir = viewOf(e.sender)?.galleries[galleryKey(pageId, itemPath)]?.dir
    if (!dir) return { error: t().run.itemNotFound }
    const abs = path.resolve(dir, file)
    if (abs !== dir && !abs.startsWith(path.join(dir, path.sep))) return { error: t().open.badLink }
    return openAbsolute(abs)
  })
}
