import { describe, expect, it } from 'vitest'
import {
  dirOf,
  galleryFileUrl,
  galleryPathFromUrl,
  imageFileUrl,
  imageIdFromUrl,
  isUrl,
  pathFromFileUrl,
  resolveAsset,
  resolveLink,
  thumbFileUrl,
  thumbFromUrl,
  thumbSize
} from './links'

describe('resolveLink', () => {
  it('スキーム付きは外部リンク（開いてよいかはメインが openSchemes で確かめる）', () => {
    expect(resolveLink('https://example.com/a?b=1', '')).toEqual({
      type: 'external',
      url: 'https://example.com/a?b=1'
    })
    expect(resolveLink('mailto:a@example.com', 'x')).toMatchObject({ type: 'external' })
    expect(resolveLink('file:///etc/passwd', '')).toMatchObject({ type: 'external' })
  })

  it('Windows のドライブ文字はスキームにしない', () => {
    expect(resolveLink('C:\\tools\\a.exe', '')).toMatchObject({ type: 'file' })
  })

  it('相対パスは baseDir 起点、/ 始まりは launcherDir 起点', () => {
    expect(resolveLink('setup.md', 'launcher/notes')).toEqual({
      type: 'file',
      path: 'launcher/notes/setup.md'
    })
    expect(resolveLink('../scripts/a.js', 'launcher/notes')).toEqual({
      type: 'file',
      path: 'launcher/scripts/a.js'
    })
    expect(resolveLink('/README.md', 'docs/deep')).toEqual({ type: 'file', path: 'README.md' })
  })

  it('# 以降は落とし、# だけならページ内リンク', () => {
    expect(resolveLink('b.md#手順', 'docs')).toEqual({ type: 'file', path: 'docs/b.md' })
    expect(resolveLink('#手順', 'docs')).toEqual({ type: 'anchor' })
  })

  it('案件フォルダより上には出ない', () => {
    expect(resolveLink('../../../etc/passwd', 'docs')).toEqual({
      type: 'file',
      path: 'etc/passwd'
    })
  })

  it('空白・日本語・バックスラッシュを含むパス', () => {
    expect(resolveLink('画像 1.png', 'docs')).toEqual({ type: 'file', path: 'docs/画像 1.png' })
    expect(resolveLink('a%20b.md', '')).toEqual({ type: 'file', path: 'a b.md' })
    expect(resolveLink('sub\\c.md', 'docs')).toEqual({ type: 'file', path: 'docs/sub/c.md' })
  })
})

describe('resolveAsset', () => {
  it('相対パスはプロトコルの URL にし、外部・data: はそのまま', () => {
    expect(resolveAsset('img/画像.png', 'docs')).toBe(
      'wl-file://project/docs/img/%E7%94%BB%E5%83%8F.png'
    )
    expect(resolveAsset('https://example.com/a.png', 'docs')).toBe('https://example.com/a.png')
    expect(resolveAsset('data:image/png;base64,AA', '')).toBe('data:image/png;base64,AA')
  })

  it('pathFromFileUrl で元に戻せる', () => {
    expect(pathFromFileUrl(resolveAsset('img/画像 1.png', 'docs'))).toBe('docs/img/画像 1.png')
    expect(pathFromFileUrl('https://example.com/a.png')).toBeUndefined()
  })
})

it('dirOf', () => {
  expect(dirOf('launcher/notes/a.md')).toBe('launcher/notes')
  expect(dirOf('a.md')).toBe('')
})

describe('galleryFileUrl', () => {
  it('番号と相対パスに戻せる。更新日時の ? は落とす', () => {
    const url = galleryFileUrl(3, 'sub/画面 1.png', 1700000000000.5)
    expect(url).toBe('wl-file://gallery/3/sub/%E7%94%BB%E9%9D%A2%201.png?v=1700000000001')
    expect(galleryPathFromUrl(url)).toEqual({ id: 3, path: 'sub/画面 1.png' })
    expect(galleryPathFromUrl(`${url}#t=0.1`)).toEqual({ id: 3, path: 'sub/画面 1.png' })
  })

  it('フォルダより上には出ない。ほかの URL は undefined', () => {
    expect(galleryPathFromUrl('wl-file://gallery/0/../../etc/passwd')).toEqual({
      id: 0,
      path: 'etc/passwd'
    })
    expect(galleryPathFromUrl('wl-file://project/a.png')).toBeUndefined()
    expect(galleryPathFromUrl('wl-file://gallery/x/a.png')).toBeUndefined()
  })
})

describe('thumbFileUrl', () => {
  it('番号・相対パス・更新日時・大きさに戻せる', () => {
    const url = thumbFileUrl(1, 'docs/仕様 1.pdf', 1700000000000.5, 300)
    expect(url).toBe('wl-file://thumb/1/docs/%E4%BB%95%E6%A7%98%201.pdf?v=1700000000001&s=320')
    expect(thumbFromUrl(url)).toEqual({
      id: 1,
      path: 'docs/仕様 1.pdf',
      mtime: 1700000000001,
      size: 320
    })
  })

  it('フォルダより上には出ない。大きさは上限と下限に収める。ほかの URL は undefined', () => {
    expect(thumbFromUrl('wl-file://thumb/0/../a.pdf?s=99999')).toEqual({
      id: 0,
      path: 'a.pdf',
      mtime: 0,
      size: 1024
    })
    expect(thumbFromUrl('wl-file://gallery/0/a.pdf')).toBeUndefined()
    expect(galleryPathFromUrl('wl-file://thumb/0/a.pdf')).toBeUndefined()
  })

  it('大きさは 64 刻みに切り上げる', () => {
    expect(thumbSize(1)).toBe(64)
    expect(thumbSize(80)).toBe(128)
    expect(thumbSize(Number.NaN)).toBe(64)
  })
})

describe('imageFileUrl', () => {
  it('番号に戻せる。更新日時の ? は落とす', () => {
    const url = imageFileUrl(2, 1700000000000.5)
    expect(url).toBe('wl-file://image/2?v=1700000000001')
    expect(imageIdFromUrl(url)).toBe(2)
    expect(imageIdFromUrl('wl-file://image/2')).toBe(2)
  })

  it('ほかの URL は undefined', () => {
    expect(imageIdFromUrl('wl-file://image/2/a.png')).toBeUndefined()
    expect(imageIdFromUrl('wl-file://image/x')).toBeUndefined()
    expect(imageIdFromUrl('wl-file://project/2')).toBeUndefined()
  })
})

describe('isUrl', () => {
  it('スキーム付きだけ。ドライブ名やパスは含めない', () => {
    expect(isUrl('https://example.com/a.png')).toBe(true)
    expect(isUrl('data:image/png;base64,AA')).toBe(true)
    expect(isUrl('C:\\img\\a.png')).toBe(false)
    expect(isUrl('/img/a.png')).toBe(false)
    expect(isUrl('${workDir}/a.png')).toBe(false)
  })
})
