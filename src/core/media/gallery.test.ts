import { describe, expect, it } from 'vitest'
import { galleryKey, listGallery, matchGlob, mediaOf, viewableFiles } from './gallery'
import type { DirEntry, GalleryOptions } from './gallery'

/** 相対パス → 中身。名前が / で終わればフォルダ */
function fakeDir(tree: Record<string, Array<string | [string, number]>>) {
  return async (rel: string): Promise<DirEntry[] | undefined> =>
    tree[rel]?.map((e) => {
      const [name, mtime] = typeof e === 'string' ? [e, 0] : e
      return name.endsWith('/')
        ? { name: name.slice(0, -1), dir: true, mtime }
        : { name, dir: false, mtime }
    })
}

const OPTIONS: GalleryOptions = { sort: 'name', subfolders: false }

describe('ファイルの大きさ', () => {
  it('読めた大きさだけを渡す（list で出す）', async () => {
    const listDir = async (): Promise<DirEntry[]> => [
      { name: 'a.png', dir: false, mtime: 0, bytes: 1536 },
      { name: 'b.png', dir: false, mtime: 0 }
    ]
    const r = await listGallery(OPTIONS, listDir)
    expect('sections' in r && r.sections[0].files.map((f) => f.bytes)).toEqual([1536, undefined])
  })
})

describe('mediaOf', () => {
  it('拡張子で画像・動画・そのほかに分ける（大文字も）', () => {
    expect(mediaOf('a.PNG')).toBe('image')
    expect(mediaOf('a.webp')).toBe('image')
    expect(mediaOf('a.mp4')).toBe('video')
    expect(mediaOf('a.OGG')).toBe('audio')
    expect(mediaOf('a.pdf')).toBe('other')
    expect(mediaOf('README')).toBe('other')
  })
})

describe('matchGlob', () => {
  it('* と ? だけを特別に扱い、大文字・小文字は区別しない', () => {
    expect(matchGlob('*.png', 'A.PNG')).toBe(true)
    expect(matchGlob('*.png', 'a.png.txt')).toBe(false)
    expect(matchGlob('shot-??.jpg', 'shot-01.jpg')).toBe(true)
    expect(matchGlob('a+b.png', 'a+b.png')).toBe(true)
    expect(matchGlob('a.png', 'aXpng')).toBe(false)
  })
})

describe('listGallery', () => {
  it('既定は画像と動画だけを、数字を数として名前の順に並べる', async () => {
    const r = await listGallery(
      OPTIONS,
      fakeDir({ '': ['img10.png', 'img2.png', 'memo.txt', 'clip.mp4', '.hidden.png', 'sub/'] })
    )
    expect('sections' in r && r.sections).toEqual([
      {
        dir: '',
        files: [
          { path: 'clip.mp4', name: 'clip.mp4', media: 'video', mtime: 0 },
          { path: 'img2.png', name: 'img2.png', media: 'image', mtime: 0 },
          { path: 'img10.png', name: 'img10.png', media: 'image', mtime: 0 }
        ]
      }
    ])
    expect(r.dirs).toEqual([''])
  })

  it('files を書けば、そのワイルドカードに合うものだけ（画像でなくても）', async () => {
    const r = await listGallery(
      { ...OPTIONS, files: ['*.pdf', 'a.*'] },
      fakeDir({ '': ['a.png', 'b.png', 'spec.pdf'] })
    )
    expect('sections' in r && r.sections[0].files.map((f) => f.name)).toEqual(['a.png', 'spec.pdf'])
  })

  it('sort: date は新しい順', async () => {
    const r = await listGallery(
      { ...OPTIONS, sort: 'date' },
      fakeDir({
        '': [
          ['old.png', 1],
          ['new.png', 3],
          ['mid.png', 2]
        ]
      })
    )
    expect('sections' in r && r.sections[0].files.map((f) => f.name)).toEqual([
      'new.png',
      'mid.png',
      'old.png'
    ])
  })

  it('subfolders はサブフォルダを深さ優先で区切り、空のフォルダは出さない', async () => {
    const r = await listGallery(
      { ...OPTIONS, subfolders: true },
      fakeDir({
        '': ['top.png', 'b/', 'a/'],
        a: ['a1.png', 'deep/'],
        'a/deep': ['d.png'],
        b: ['note.txt']
      })
    )
    expect('sections' in r && r.sections.map((s) => [s.dir, s.files.map((f) => f.path)])).toEqual([
      ['', ['top.png']],
      ['a', ['a/a1.png']],
      ['a/deep', ['a/deep/d.png']]
    ])
    expect(r.dirs).toEqual(['', 'a', 'a/deep', 'b'])
  })

  it('フォルダが無ければ sections を返さない', async () => {
    const r = await listGallery(OPTIONS, fakeDir({}))
    expect('sections' in r).toBe(false)
    expect(r.dirs).toEqual([''])
  })

  it('上限を超えた分は出さず truncated にする', async () => {
    const names = Array.from({ length: 2005 }, (_, i) => `${i}.png`)
    const r = await listGallery(OPTIONS, fakeDir({ '': names }))
    expect('sections' in r && r.sections[0].files.length).toBe(2000)
    expect('sections' in r && r.truncated).toBe(true)
  })
})

describe('viewableFiles・galleryKey', () => {
  it('拡大表示で送れるのは画像と動画だけ。鍵はページ ID と位置', () => {
    const files = viewableFiles({
      id: 0,
      dir: '/x',
      truncated: false,
      missing: false,
      sections: [
        {
          dir: '',
          files: [
            { path: 'a.png', name: 'a.png', media: 'image', mtime: 0 },
            { path: 'b.pdf', name: 'b.pdf', media: 'other', mtime: 0 }
          ]
        },
        { dir: 's', files: [{ path: 's/c.mp4', name: 'c.mp4', media: 'video', mtime: 0 }] }
      ]
    })
    expect(files.map((f) => f.path)).toEqual(['a.png', 's/c.mp4'])
    expect(galleryKey('top', [2, 0])).toBe('top/2.0')
  })
})

describe('sounds', () => {
  it('audio なら既定で音声だけを出す', async () => {
    const r = await listGallery(
      { ...OPTIONS, audio: true },
      fakeDir({ '': ['a.wav', 'b.png', 'c.mp3'] })
    )
    expect('sections' in r && r.sections[0].files.map((f) => f.name)).toEqual(['a.wav', 'c.mp3'])
  })

  it('直下のファイルを先頭に、サブフォルダを名前の順に深さ優先で区切る。ファイルの無いフォルダは出さない', async () => {
    const r = await listGallery(
      { ...OPTIONS, audio: true, subfolders: true },
      fakeDir({
        '': ['se/', 'bgm/', 'jingle.wav'],
        bgm: ['title.ogg', 'battle/'],
        'bgm/battle': ['boss.wav'],
        se: ['ui/'],
        'se/ui': ['click.wav']
      })
    )
    expect('sections' in r && r.sections.map((s) => s.dir)).toEqual([
      '',
      'bgm',
      'bgm/battle',
      'se/ui'
    ])
  })
})
