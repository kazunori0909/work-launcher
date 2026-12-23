import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { findItem, launcherDirNextToApp, loadProjectView } from './project'

describe('launcherDirNextToApp', () => {
  const root = mkdtempSync(path.join(os.tmpdir(), 'next-to-app-'))
  const withProject = path.join(root, 'with')
  const without = path.join(root, 'without')
  mkdirSync(withProject)
  mkdirSync(without)
  writeFileSync(path.join(withProject, 'work.launcher'), '')

  it('exe と同じフォルダに work.launcher があれば、そのフォルダ', () => {
    expect(launcherDirNextToApp(path.join(withProject, 'WorkLauncher.exe'), {})).toBe(withProject)
    expect(launcherDirNextToApp(path.join(without, 'WorkLauncher.exe'), {})).toBeUndefined()
  })

  it('ポータブル版は、展開先ではなく元の exe の置き場所を見る', () => {
    const extracted = path.join(without, 'WorkLauncher.exe')
    expect(launcherDirNextToApp(extracted, { PORTABLE_EXECUTABLE_DIR: withProject })).toBe(
      withProject
    )
  })
})

describe('loadProjectView・findItem', () => {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'project-view-'))
  mkdirSync(path.join(dir, 'launcher'))
  writeFileSync(path.join(dir, 'work.launcher'), '')
  writeFileSync(path.join(dir, 'launcher/style.css'), '.app { color: red }')
  writeFileSync(path.join(dir, 'launcher/notes.md'), '# メモ')
  writeFileSync(
    path.join(dir, 'launcher/config.yaml'),
    `version: 1
style: launcher/style.css
pages:
  - id: top
    items:
      - md: launcher/notes.md
      - md: launcher/none.md
      - group: g
        items:
          - open: a
`
  )

  it('style・md を読み、読もうとしたファイルを返す。無い md は警告', async () => {
    const { view, files } = await loadProjectView(dir)
    expect(view.css).toEqual(['.app { color: red }'])
    expect(view.mdfiles.top['launcher/notes.md']).toEqual({
      path: 'launcher/notes.md',
      text: '# メモ'
    })
    expect(view.mdfiles.top['launcher/none.md']).toEqual({
      path: 'launcher/none.md',
      text: undefined
    })
    expect(view.diagnostics).toMatchObject([
      { level: 'warning', message: expect.stringContaining('launcher/none.md') }
    ])
    expect(files).toContain(path.join(dir, 'launcher/config.local.yaml'))
  })

  it('案件が無ければ開始画面の中身', async () => {
    const { view, files } = await loadProjectView(undefined)
    expect(view.launcherDir).toBeUndefined()
    expect(files).toEqual([])
  })

  it('ページ ID と位置の並びで項目を探す', async () => {
    const { view } = await loadProjectView(dir)
    expect(findItem(view, 'top', [2, 0])?.item).toEqual({ kind: 'open', path: 'a' })
    expect(findItem(view, 'top', [9])).toBeUndefined()
    expect(findItem(view, 'none', [0])).toBeUndefined()
    expect(findItem(undefined, 'top', [0])).toBeUndefined()
  })
})

describe('loadProjectView の gallery', () => {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'project-gallery-'))
  // 案件の外のフォルダ（絶対パスで指す）
  const outside = mkdtempSync(path.join(os.tmpdir(), 'gallery-outside-'))
  mkdirSync(path.join(dir, 'launcher'))
  mkdirSync(path.join(dir, 'shots'))
  writeFileSync(path.join(dir, 'work.launcher'), '')
  writeFileSync(path.join(dir, 'shots/a.svg'), '<svg width="300" height="100"></svg>')
  writeFileSync(path.join(outside, 'b.svg'), '<svg viewBox="0 0 50 100"></svg>')
  writeFileSync(
    path.join(dir, 'launcher/config.yaml'),
    `version: 1
pages:
  - id: top
    items:
      - gallery: shots
      - group: g
        items:
          - gallery: ${JSON.stringify(outside)}
            layout: justified
      - gallery: none
`
  )

  it('相対は作業フォルダから、絶対パスはそのまま。justified だけ画像の大きさを読む', async () => {
    const { view, files } = await loadProjectView(dir)
    expect(view.galleries['top/0']).toMatchObject({
      id: 0,
      dir: path.join(dir, 'shots'),
      missing: false,
      sections: [{ dir: '', files: [{ path: 'a.svg', media: 'image' }] }]
    })
    expect(view.galleries['top/0'].sections[0].files[0].width).toBeUndefined()
    expect(view.galleries['top/1.0']).toMatchObject({
      id: 1,
      dir: outside,
      sections: [{ files: [{ path: 'b.svg', width: 50, height: 100 }] }]
    })
    expect(view.galleries['top/2']).toMatchObject({ id: 2, missing: true, sections: [] })
    expect(view.diagnostics).toMatchObject([
      { level: 'warning', message: expect.stringContaining('none') }
    ])
    // 無いフォルダも、できたときに気づけるよう見張る
    expect(files).toEqual(
      expect.arrayContaining([path.join(dir, 'shots'), outside, path.join(dir, 'none')])
    )
  })
})

describe('loadProjectView の image', () => {
  const root = mkdtempSync(path.join(os.tmpdir(), 'project-image-'))
  const dir = path.join(root, 'repo')
  mkdirSync(path.join(dir, 'launcher'), { recursive: true })
  writeFileSync(path.join(dir, 'work.launcher'), '')
  writeFileSync(path.join(dir, 'launcher/a.png'), 'x')
  writeFileSync(path.join(root, 'outside.png'), 'x')
  const outside = path.join(root, 'outside.png')
  writeFileSync(
    path.join(dir, 'launcher/config.yaml'),
    `version: 1
pages:
  - id: top
    items:
      - image: launcher/a.png
      - image: ../outside.png
      - image: ${JSON.stringify(outside)}
      - image: \${launcherDir}/launcher/a.png
      - image: launcher/none.png
      - image: https://example.com/a.png
      - group: g
        items:
          - image: launcher/a.png
`
  )

  it('相対は launcherDir 起点、絶対パス・変数も使え、フォルダの外も指せる。URL は含めない', async () => {
    const { view, files } = await loadProjectView(dir)
    const images = view.images.top
    expect(Object.keys(images)).toEqual([
      'launcher/a.png',
      '../outside.png',
      outside,
      '${launcherDir}/launcher/a.png',
      'launcher/none.png'
    ])
    expect(images['launcher/a.png'].file).toBe(path.join(dir, 'launcher/a.png'))
    expect(images['../outside.png'].file).toBe(outside)
    expect(images[outside].file).toBe(outside)
    expect(images['${launcherDir}/launcher/a.png'].file).toBe(path.join(dir, 'launcher/a.png'))
    expect(images['launcher/a.png'].mtime).toBeGreaterThan(0)
    expect(images['launcher/none.png'].mtime).toBe(0)
    expect(new Set(Object.values(images).map((i) => i.id)).size).toBe(5)
    expect(files).toContain(outside)
    expect(files).toContain(path.join(dir, 'launcher/none.png'))
  })
})

describe('cwd の違うページ', () => {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'project-cwd-'))
  mkdirSync(path.join(dir, 'launcher'))
  writeFileSync(path.join(dir, 'work.launcher'), '')
  for (const name of ['a', 'b']) {
    mkdirSync(path.join(dir, name))
    writeFileSync(path.join(dir, name, 'x.md'), name)
    writeFileSync(path.join(dir, name, 'x.png'), name)
  }
  const page = (id: string): string => `  - id: ${id}
    cwd: ${id}
    items:
      - md: \${workDir}/x.md
      - image: \${workDir}/x.png
`
  writeFileSync(
    path.join(dir, 'launcher/config.yaml'),
    `version: 1\npages:\n${page('a')}${page('b')}`
  )

  it('同じ書き方の md・image でも、それぞれのページのファイルになる', async () => {
    const { view } = await loadProjectView(dir)
    const md = '${workDir}/x.md'
    const png = '${workDir}/x.png'
    expect(view.mdfiles.a[md].text).toBe('a')
    expect(view.mdfiles.b[md].text).toBe('b')
    expect(view.images.a[png].file).toBe(path.join(dir, 'a/x.png'))
    expect(view.images.b[png].file).toBe(path.join(dir, 'b/x.png'))
    expect(view.images.a[png].id).not.toBe(view.images.b[png].id)
  })
})
