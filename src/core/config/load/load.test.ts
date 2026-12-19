import { describe, expect, it } from 'vitest'
import { loadConsoleRules } from '.'
import { errorMessage, loadFiles, loadItems, memoryReader, TEST_DIR } from './testing'

const CONFIG = 'launcher/config.yaml'
const LOCAL = 'launcher/config.local.yaml'

describe('loadProject', () => {
  it('ページと項目を読み、include を展開する', async () => {
    const r = await loadFiles({
      [CONFIG]: `
version: 1
title: Sample
cwd: ../scripts
style: launcher/style.css
pages:
  - id: top
    title: メイン
    items:
      - bat: build.bat
        sh: ./build.sh
        label: ビルド
  - include: launcher/pages/tools.yaml
`,
      'launcher/pages/tools.yaml': `
id: tools
items:
  - url: https://example.com/search
    params: { q: あいうえお, n: 10 }
`
    })
    expect(r.diagnostics).toEqual([])
    expect(r.project?.title).toBe('Sample')
    expect(r.project?.styles).toEqual(['launcher/style.css'])
    expect(r.project?.scripts).toEqual(['launcher/scripts'])
    expect(r.project?.cwd).toBe('../scripts')
    expect(r.project?.pages.map((p) => p.id)).toEqual(['top', 'tools'])
    expect(r.project?.pages[0].items[0]).toMatchObject({
      kind: 'exec',
      scripts: { bat: 'build.bat', sh: './build.sh' },
      label: 'ビルド'
    })
    expect(r.project?.pages[1].items[0]).toMatchObject({
      kind: 'url',
      params: { q: 'あいうえお', n: '10' }
    })
  })

  it('config.yaml が無ければエラーだけ返す', async () => {
    const r = await loadFiles({})
    expect(r.project).toBeUndefined()
    expect(r.diagnostics[0]).toMatchObject({ level: 'error', file: CONFIG })
  })

  it('YAML の構文エラーは行番号つきで返し、ページは出さない', async () => {
    const r = await loadFiles({ [CONFIG]: 'version: 1\npages:\n  - id: top\n   items: [' })
    expect(r.project).toBeUndefined()
    expect(r.diagnostics[0].line).toBeGreaterThan(0)
  })

  it('対応していない version はページを出さない', async () => {
    const r = await loadFiles({ [CONFIG]: 'version: 2\npages: []' })
    expect(r.project).toBeUndefined()
  })

  it('未知のキーは警告にとどめる', async () => {
    const r = await loadFiles({
      [CONFIG]:
        'version: 1\nfuture: 1\npages:\n  - id: top\n    items:\n      - open: a\n        color: red'
    })
    expect(r.project?.pages[0].items[0].kind).toBe('open')
    expect(r.diagnostics.map((d) => d.level)).toEqual(['warning', 'warning'])
  })

  it('Windows では、/ や \\ が1つだけ先頭にあるパスを警告する', async () => {
    const files = {
      [CONFIG]: `version: 1
cwd: /work
style: \\style.css
scm:
  root: /repos
pages:
  - id: top
    cwd: ./ok
    items:
      - open: /docs/a.pdf
      - image: \\\\server\\share\\a.png
      - image: \${workDir}/a.png
      - bat: a.bat
        cwd: /tools
      - git: g
        repos:
          - url: https://example.com/a.git
            dir: /a
      - group: g
        items:
          - gallery: /shots`
    }
    const win = await loadFiles(files, 'win32')
    expect(win.project?.pages[0].items[0].kind).toBe('open')
    expect(win.diagnostics.map((d) => d.message.split(' は、')[0])).toEqual([
      '最上位: cwd の /work',
      '最上位: style の \\style.css',
      '項目 open: open の /docs/a.pdf',
      '項目 bat: cwd の /tools',
      '項目 git: dir の /a',
      '項目 gallery: gallery の /shots',
      'scm: root の /repos'
    ])
    // 先頭の文字は書いたとおりに案内する
    expect(win.diagnostics[1].message).toContain('先頭の \\ を外すか')
    expect((await loadFiles(files, 'darwin')).diagnostics).toEqual([])
  })

  it('include 先が無い・ページ ID が不正なら、そのページを飛ばす', async () => {
    const r = await loadFiles({
      [CONFIG]: 'version: 1\npages:\n  - include: none.yaml\n  - id: "a b"\n  - id: ok'
    })
    expect(r.project?.pages.map((p) => p.id)).toEqual(['ok'])
    expect(r.diagnostics.filter((d) => d.level === 'error')).toHaveLength(2)
  })
})

describe('項目', () => {
  it('function は scripts.js の関数名として読む', async () => {
    const { items } = await loadItems('- function: hello')
    expect(items).toEqual([{ kind: 'function', fn: 'hello' }])
  })

  it('break と heading を読む', async () => {
    const { items } = await loadItems('- break\n- break:\n- heading: ビルド')
    expect(items).toMatchObject([
      { kind: 'break' },
      { kind: 'break' },
      { kind: 'heading', text: 'ビルド' }
    ])
  })

  it('md は1行で .md で終わればファイル、それ以外は本文', async () => {
    const { items } = await loadItems(`
- md: launcher/notes/release.md
- md: |
    docs/a.md
- md: "**注意** docs/a.md を見る。"
- md: |
    # 見出し
    docs/a.md
`)
    expect(items).toMatchObject([
      { kind: 'mdfile', path: 'launcher/notes/release.md' },
      { kind: 'mdfile', path: 'docs/a.md' },
      { kind: 'markdown', content: '**注意** docs/a.md を見る。' },
      { kind: 'markdown', content: '# 見出し\ndocs/a.md\n' }
    ])
  })

  it('group・buttons・select を読む', async () => {
    const { items, diagnostics } = await loadItems(`
- group: 資料
  icon: folder
  items:
    - buttons:
        - excel: a.xlsx
        - { excel: a.xlsx, readonly: true, label: 読取専用 }
    - select: env
      label: 接続先
      options: [dev, { label: 本番, value: prod }, 1]
      default: prod
      remember: true
- group:
  items: []
`)
    expect(diagnostics).toEqual([])
    expect(items).toMatchObject([
      {
        kind: 'group',
        title: '資料',
        icon: 'folder',
        items: [
          {
            kind: 'buttons',
            items: [
              { kind: 'excel', path: 'a.xlsx', readonly: false },
              { kind: 'excel', readonly: true, label: '読取専用' }
            ]
          },
          {
            kind: 'select',
            id: 'env',
            name: 'env',
            control: 'select',
            label: '接続先',
            options: [
              { label: 'dev', value: 'dev' },
              { label: '本番', value: 'prod' },
              { label: '1', value: '1' }
            ],
            default: 'prod',
            remember: true
          }
        ]
      },
      { kind: 'group', items: [] }
    ])
    expect(items[1]).toEqual({ kind: 'group', items: [] })
  })

  it('radio・checkbox は表示の違う select として読む', async () => {
    const { items, diagnostics } = await loadItems(`
- { radio: mode, options: [debug, release], default: release, remember: true }
- { checkbox: dry, label: 試しに実行, on: --dry-run, off: '' }
- { checkbox: force, default: true }
`)
    expect(diagnostics).toEqual([])
    const select = { kind: 'select', remember: false }
    expect(items).toEqual([
      {
        ...select,
        id: 'mode',
        name: 'mode',
        control: 'radio',
        options: [
          { label: 'debug', value: 'debug' },
          { label: 'release', value: 'release' }
        ],
        default: 'release',
        remember: true
      },
      {
        ...select,
        id: 'dry',
        name: 'dry',
        control: 'checkbox',
        label: '試しに実行',
        options: [
          { label: 'on', value: '--dry-run' },
          { label: 'off', value: '' }
        ],
        default: ''
      },
      {
        ...select,
        id: 'force',
        name: 'force',
        control: 'checkbox',
        options: [
          { label: 'on', value: 'true' },
          { label: 'off', value: 'false' }
        ],
        default: 'true'
      }
    ])
  })

  it('slider は min・max で数値、options で選択肢のスライダーとして読む', async () => {
    const { items, diagnostics } = await loadItems(`
- { slider: volume, label: 音量, min: 0, max: 100, step: 5, default: 50, width: 240, input: true }
- { slider: zoom, min: 0.5, max: 2, step: 0.25 }
- { slider: level, options: [low, middle, high], default: middle }
- { slider: wide, options: [a, b], width: 100% }
`)
    expect(diagnostics).toEqual([])
    const select = { kind: 'select', control: 'slider', remember: false }
    expect(items).toEqual([
      {
        ...select,
        id: 'volume',
        name: 'volume',
        label: '音量',
        options: [],
        range: { min: 0, max: 100, step: 5 },
        default: '50',
        width: '240px',
        input: true
      },
      {
        ...select,
        id: 'zoom',
        name: 'zoom',
        options: [],
        range: { min: 0.5, max: 2, step: 0.25 }
      },
      {
        ...select,
        id: 'level',
        name: 'level',
        options: [
          { label: 'low', value: 'low' },
          { label: 'middle', value: 'middle' },
          { label: 'high', value: 'high' }
        ],
        default: 'middle'
      },
      {
        ...select,
        id: 'wide',
        name: 'wide',
        options: [
          { label: 'a', value: 'a' },
          { label: 'b', value: 'b' }
        ],
        width: '100%'
      }
    ])
  })

  it('select・radio・checkbox の change は関数名として読む', async () => {
    const { items, diagnostics } = await loadItems(`
- { select: env, options: [dev], change: onEnvChange }
- { radio: mode, options: [a], change: onModeChange }
- { checkbox: dry, change: onDryChange }
`)
    expect(diagnostics).toEqual([])
    expect(items.map((i) => i.kind === 'select' && i.change)).toEqual([
      'onEnvChange',
      'onModeChange',
      'onDryChange'
    ])
  })
})

describe('項目の誤りは、その項目だけエラーにする', () => {
  it.each([
    ['種類キーが無い', '- label: 種類なし', '種類なし: 種類キーがありません'],
    ['button は種類キーではない', '- button: hello', '種類キーがありません'],
    ['markdown は種類キーではない', '- markdown: "# 旧"', '種類キーがありません'],
    ['mdfile は種類キーではない', '- mdfile: a.md', '種類キーがありません'],
    ['種類キーが2つ', '- { excel: a.xlsx, open: b }', '種類キーが複数あります'],
    ['bat と sh 以外の併記', '- { bat: a, powershell: b }', '併記できるのは bat と sh だけ'],
    ['readonly が真偽値でない', '- { excel: a.xlsx, readonly: "yes" }', 'readonly は true / false'],
    ['heading の値が無い', '- heading:', 'heading'],
    ['buttons が並びでない', '- buttons: a', 'buttons にはボタンを'],
    ['select の ID', "- { select: 'a b', options: [x] }", 'select の ID が正しくありません'],
    ['select の options が無い', '- { select: s }', 'options で選択肢を'],
    [
      'default が options に無い',
      '- { select: s, options: [x], default: y }',
      'default が options にありません'
    ],
    ['radio の options が無い', '- { radio: m }', 'radio には options で選択肢を'],
    ['checkbox の on と off が同じ', '- { checkbox: c, on: x, off: x }', 'on と off が同じ値です'],
    ['checkbox の default', '- { checkbox: c, default: yes }', 'default は true / false'],
    ['slider に何も無い', '- { slider: s }', 'slider には options で選択肢を'],
    [
      'slider に options と min・max',
      '- { slider: s, options: [a], min: 0, max: 1 }',
      'どちらか一方を'
    ],
    ['slider の max が min 以下', '- { slider: s, min: 5, max: 5 }', 'max を min より大きく'],
    ['slider の min が無い', '- { slider: s, max: 5 }', 'min と max は数値で'],
    ['slider の step', '- { slider: s, min: 0, max: 5, step: 0 }', 'step は 0 より大きい'],
    ['slider の width', "- { slider: s, min: 0, max: 5, width: '120%' }", 'width は数値（px）か'],
    ['slider の input', '- { slider: s, options: [a, b], input: true }', 'input: true は'],
    [
      'slider の default が刻みに合わない',
      '- { slider: s, min: 0, max: 10, step: 5, default: 3 }',
      'default が min・max・step に合いません'
    ]
  ])('%s', async (_, yaml, message) => {
    const { items } = await loadItems(`${yaml}\n- md: "# OK"`)
    expect(errorMessage(items[0])).toEqual(expect.stringContaining(message))
    expect(items[1].kind).toBe('markdown')
  })

  it('グループの中のグループ、ボタングループの中のボタンでない項目', async () => {
    const { items } = await loadItems(`
- group: 外
  items:
    - { group: 内, items: [] }
- buttons:
    - { open: a }
    - { heading: 見出し }
    - { select: s, options: [a] }
    - { checkbox: c }
`)
    expect(items[0]).toMatchObject({
      kind: 'group',
      items: [{ kind: 'error', message: expect.stringContaining('グループの中にグループ') }]
    })
    expect(items[1]).toMatchObject({
      kind: 'buttons',
      items: [
        { kind: 'open' },
        { kind: 'error', message: expect.stringContaining('heading は置けません') },
        { kind: 'error', message: expect.stringContaining('select は置けません') },
        { kind: 'error', message: expect.stringContaining('checkbox は置けません') }
      ]
    })
  })

  it('details を読む。中に group・details も置ける', async () => {
    const { items } = await loadItems(`
- details: 古い手順
  text: |
    1行目
    2行目
- details: 詳しく
  expanded: true
  frame: true
  items:
    - { group: 中, items: [{ open: a }] }
    - { details: さらに, text: 本文 }
- details: 空
- { details: 開閉, text: a, expanded: はい }
`)
    expect(items[0]).toEqual({
      kind: 'details',
      title: '古い手順',
      text: '1行目\n2行目',
      open: false,
      frame: false,
      items: []
    })
    expect(items[1]).toMatchObject({
      kind: 'details',
      open: true,
      frame: true,
      items: [
        { kind: 'group', items: [{ kind: 'open' }] },
        { kind: 'details', title: 'さらに', text: '本文' }
      ]
    })
    expect(errorMessage(items[2])).toContain('text か items')
    expect(errorMessage(items[3])).toContain('expanded は true / false')
  })

  it('image を読む。width は数値なら px、% はそのまま', async () => {
    const { items } = await loadItems(`
- image: img/a.png
- { image: img/a.png, width: 300, zoom: false, label: 図 }
- { image: img/a.png, width: 50% }
- { image: img/a.png, width: 120px }
- { image: img/a.png, width: 150% }
- { image: img/a.png, width: 大きい }
- { image: img/a.png, zoom: いいえ }
`)
    expect(items[0]).toEqual({ kind: 'image', path: 'img/a.png', zoom: true })
    expect(items[1]).toEqual({
      kind: 'image',
      path: 'img/a.png',
      label: '図',
      width: '300px',
      zoom: false
    })
    expect(items[2]).toMatchObject({ width: '50%' })
    expect(items[3]).toMatchObject({ width: '120px' })
    expect(errorMessage(items[4])).toContain('width')
    expect(errorMessage(items[5])).toContain('width')
    expect(errorMessage(items[6])).toContain('zoom は true / false')
  })

  it('gallery を読む。書かないキーは既定値', async () => {
    const { items } = await loadItems(`
- gallery: shots
- gallery: C:\\shots
  layout: masonry
  size: 240
  aspect: 16:9
  caption: false
  sort: date
  files: '*.png'
  subfolders: true
- { gallery: shots, layout: tiles }
- { gallery: shots, size: 大 }
- { gallery: shots, aspect: 横長 }
- { gallery: shots, files: [] }
`)
    expect(items[0]).toEqual({
      kind: 'gallery',
      path: 'shots',
      layout: 'grid',
      size: 160,
      aspect: '1 / 1',
      caption: true,
      sort: 'name',
      subfolders: false
    })
    expect(items[1]).toEqual({
      kind: 'gallery',
      path: 'C:\\shots',
      layout: 'masonry',
      size: 240,
      aspect: '16 / 9',
      caption: false,
      sort: 'date',
      files: ['*.png'],
      subfolders: true
    })
    expect(errorMessage(items[2])).toContain('grid / masonry')
    expect(errorMessage(items[3])).toContain('size')
    expect(errorMessage(items[4])).toContain('aspect')
    expect(errorMessage(items[5])).toContain('files')
  })

  it('sounds を読む。書かないキーは既定値', async () => {
    const { items } = await loadItems(`
- sounds: audio
- sounds: audio
  sort: date
  files: ['*.wav', '*.ogg']
  expanded: true
  width: 50%
- { sounds: audio, expanded: はい }
- { sounds: audio, width: 400 }
- { sounds: audio, width: 広い }
`)
    expect(items[0]).toEqual({ kind: 'sounds', path: 'audio', sort: 'name', expanded: false })
    expect(items[1]).toEqual({
      kind: 'sounds',
      path: 'audio',
      sort: 'date',
      files: ['*.wav', '*.ogg'],
      expanded: true,
      width: '50%'
    })
    expect(errorMessage(items[2])).toContain('expanded')
    expect(items[3]).toMatchObject({ width: '400px' })
    expect(errorMessage(items[4])).toContain('width')
  })

  it('アラートの項目を読む', async () => {
    const { items } = await loadItems(`
- note: メモの本文
- caution: |
    1行目
    2行目
- { warning: 警告, id: w }
- important:
`)
    expect(items[0]).toEqual({ kind: 'alert', level: 'note', text: 'メモの本文' })
    expect(items[1]).toEqual({ kind: 'alert', level: 'caution', text: '1行目\n2行目' })
    expect(items[2]).toEqual({ kind: 'alert', id: 'w', level: 'warning', text: '警告' })
    expect(errorMessage(items[3])).not.toBe(false)
  })

  it('checkbox に options は書けない（警告にとどめる）', async () => {
    const { items, diagnostics } = await loadItems('- { checkbox: c, options: [a] }')
    expect(errorMessage(items[0])).toBe(false)
    expect(diagnostics.map((d) => d.message)).toContainEqual(expect.stringContaining('options'))
  })
})

describe('info', () => {
  it('組み込みに無いツールは command が要る', async () => {
    const r = await loadFiles({
      [CONFIG]: `
version: 1
pages: []
info:
  tools:
    - git
    - mvn
    - { name: Maven, command: mvn -v, pattern: "Maven ([\\\\d.]+)" }
`
    })
    expect(r.project?.info.tools.map((t) => t.name)).toEqual(['git', 'Maven'])
    expect(r.diagnostics).toHaveLength(1)
  })

  it('ローカルの同じ名前のツールは置き換え、新しいツールは足す', async () => {
    const r = await loadFiles({
      [CONFIG]: 'version: 1\npages: []\ninfo:\n  tools: [git, node]\n  env: [PATH]',
      [LOCAL]:
        'info:\n  tools:\n    - { name: node, command: node -v }\n    - java\n  env: [PATH, HOME]'
    })
    expect(r.project?.info.tools).toEqual([
      { name: 'git' },
      { name: 'node', command: 'node -v', pattern: undefined },
      { name: 'java' }
    ])
    expect(r.project?.info.env).toEqual(['PATH', 'HOME'])
  })

  it('ローカルで hidden: true を書いたツールは出さない（組み込みに無い名前でも command は要らない）', async () => {
    const r = await loadFiles({
      [CONFIG]: `
version: 1
pages: []
info:
  tools:
    - git
    - node
    - { name: Maven, command: mvn -v }
`,
      [LOCAL]:
        'info:\n  tools:\n    - { name: node, hidden: true }\n    - { name: Maven, hidden: true }'
    })
    expect(r.project?.info.tools.map((t) => t.name)).toEqual(['git'])
    expect(r.diagnostics).toEqual([])
  })

  it('レジストリはパスだけか { name, path }。ローカルは同じパスを上書きする', async () => {
    const r = await loadFiles({
      [CONFIG]: `
version: 1
pages: []
info:
  registry:
    - HKLM\\SYSTEM\\CurrentControlSet\\Control\\FileSystem\\LongPathsEnabled
    - { name: JDK, path: HKLM\\SOFTWARE\\JavaSoft\\JDK\\CurrentVersion }
    - HKCU\\Software\\Example\\
    - SOFTWARE\\NoHive
`,
      [LOCAL]: `
info:
  registry:
    - { name: 長いパス, path: HKLM\\SYSTEM\\CurrentControlSet\\Control\\FileSystem\\LongPathsEnabled }
`
    })
    expect(r.project?.info.registry).toEqual([
      {
        name: '長いパス',
        path: 'HKLM\\SYSTEM\\CurrentControlSet\\Control\\FileSystem\\LongPathsEnabled'
      },
      { name: 'JDK', path: 'HKLM\\SOFTWARE\\JavaSoft\\JDK\\CurrentVersion' },
      { name: 'Example', path: 'HKCU\\Software\\Example\\' }
    ])
    expect(r.diagnostics).toMatchObject([
      { level: 'error', message: expect.stringContaining('NoHive') }
    ])
  })
})

describe('ローカル設定', () => {
  it('id はグループ・ボタングループの中の項目も置き換える', async () => {
    const { items, diagnostics } = await loadItems(
      `
- group: 資料
  items:
    - buttons:
        - { id: spec, excel: a.xlsx }
    - { select: env, options: [dev, stg] }
`,
      {
        [LOCAL]: `
pages:
  - id: top
    items:
      - { id: spec, excel: mine.xlsx }
      - { select: env, options: [dev, local] }
      - { open: new }
`
      }
    )
    expect(diagnostics).toEqual([])
    expect(items).toMatchObject([
      {
        kind: 'group',
        items: [
          { kind: 'buttons', items: [{ path: 'mine.xlsx' }] },
          { kind: 'select', options: [{ value: 'dev' }, { value: 'local' }] }
        ]
      },
      { kind: 'open', path: 'new' }
    ])
  })

  it('最上位・ページ・項目を合成する', async () => {
    const r = await loadFiles({
      [CONFIG]: `
version: 1
pages:
  - id: top
    items:
      - { id: build, bat: build.bat }
      - { open: docs }
  - id: tools
    replace: true
    items:
      - { open: a }
`,
      [LOCAL]: `
cwd: D:/work
style: my.css
scripts: [launcher/scripts, mine.js]
pages:
  - id: top
    items:
      - { id: build, bat: my-build.bat }
      - { open: mine }
  - id: tools
    replace: true
    items:
      - { open: b }
  - id: personal
    items: []
`
    })
    expect(r.diagnostics).toEqual([])
    const p = r.project!
    expect(p.cwd).toBe('D:/work')
    expect(p.styles).toEqual(['my.css'])
    expect(p.scripts).toEqual(['launcher/scripts', 'mine.js'])
    expect(p.pages.map((x) => x.id)).toEqual(['top', 'tools', 'personal'])
    expect(p.pages[0].items).toMatchObject([
      { kind: 'exec', scripts: { bat: 'my-build.bat' } },
      { kind: 'open', path: 'docs' },
      { kind: 'open', path: 'mine' }
    ])
    expect(p.pages[1].items).toMatchObject([{ path: 'b' }])
    expect(p.pages.some((x) => 'replace' in x)).toBe(false)
  })
})

describe('loadConsoleRules', () => {
  it('個人用を先に並べ、誤ったルールは飛ばす', async () => {
    const r = await loadConsoleRules(
      TEST_DIR,
      memoryReader({
        'launcher/console.yaml': `
rules:
  - { pattern: "error", level: error }
  - { pattern: "(", level: warn }
  - { pattern: "x", level: loud }
`,
        'launcher/console.local.yaml': 'rules:\n  - { pattern: "mine", color: "#f00" }'
      })
    )
    expect(r.rules).toEqual([
      { pattern: 'mine', flags: undefined, level: 'info', color: '#f00' },
      { pattern: 'error', flags: undefined, level: 'error', color: undefined }
    ])
    expect(r.diagnostics).toHaveLength(2)
  })
})

describe('openSchemes', () => {
  const top = 'pages:\n  - id: top\n    items: []\n'

  it('省略したら undefined（既定を使う）', async () => {
    const r = await loadFiles({ [CONFIG]: `version: 1\n${top}` })
    expect(r.project?.openSchemes).toBeUndefined()
  })

  it('正規化して読み、重複を除く', async () => {
    const r = await loadFiles({
      [CONFIG]: `version: 1\nopenSchemes: [HTTPS, 'file:', https]\n${top}`
    })
    expect(r.diagnostics).toEqual([])
    expect(r.project?.openSchemes).toEqual(['https', 'file'])
  })

  it('スキームとして書けないものはエラーにし、残りを使う', async () => {
    const r = await loadFiles({
      [CONFIG]: `version: 1\nopenSchemes: [https, 'http://', 3]\n${top}`
    })
    expect(r.project?.openSchemes).toEqual(['https'])
    expect(r.diagnostics.map((d) => d.message)).toEqual([
      'openSchemes にはスキーム名（http・file など）を並べてください: http://',
      'openSchemes にはスキーム名（http・file など）を並べてください: 3'
    ])
  })

  it('javascript などは書けない', async () => {
    const r = await loadFiles({
      [CONFIG]: `version: 1\nopenSchemes: [https, JavaScript, data]\n${top}`
    })
    expect(r.project?.openSchemes).toEqual(['https'])
    expect(r.diagnostics.map((d) => d.message)).toEqual([
      'openSchemes に javascript は書けません',
      'openSchemes に data は書けません'
    ])
  })

  it('空の並びなら何も開かない', async () => {
    const r = await loadFiles({ [CONFIG]: `version: 1\nopenSchemes: []\n${top}` })
    expect(r.project?.openSchemes).toEqual([])
  })

  it('ローカル設定に書いたら置き換える', async () => {
    const r = await loadFiles({
      [CONFIG]: `version: 1\nopenSchemes: [https]\n${top}`,
      [LOCAL]: 'openSchemes: [http, https, file]\n'
    })
    expect(r.project?.openSchemes).toEqual(['http', 'https', 'file'])
    const kept = await loadFiles({
      [CONFIG]: `version: 1\nopenSchemes: [https]\n${top}`,
      [LOCAL]: 'title: mine\n'
    })
    expect(kept.project?.openSchemes).toEqual(['https'])
  })
})

describe('git と scm', () => {
  it('git の項目を読む', async () => {
    const { items, diagnostics } = await loadItems(`
      - git: リポジトリ
        repos:
          - url: https://example.com/app.git
          - url: git@example.com:org/web.git
            dir: web2
            branch: develop
            label: 画面
    `)
    expect(diagnostics).toEqual([])
    expect(items[0]).toEqual({
      kind: 'git',
      title: 'リポジトリ',
      repos: [
        { url: 'https://example.com/app.git' },
        { url: 'git@example.com:org/web.git', dir: 'web2', branch: 'develop', label: '画面' }
      ]
    })
  })

  it('repos が無い・url が無い・repos の知らないキーはエラー、項目の root は警告', async () => {
    const { items, diagnostics } = await loadItems(`
      - git: a
      - git: b
        repos: [{ dir: x }]
      - git: c
        repos: [{ url: u, path: x }]
      - git: d
        root: ..
        repos: [{ url: u }]
    `)
    expect(items.map(errorMessage)).toEqual([
      expect.stringContaining('repos'),
      expect.stringContaining('url'),
      expect.stringContaining('path'),
      false
    ])
    expect(diagnostics).toEqual([
      expect.objectContaining({ level: 'warning', message: expect.stringContaining('root') })
    ])
  })

  it('scm を読み、ローカルで値ごとに上書きする', async () => {
    const r = await loadFiles({
      [CONFIG]: 'version: 1\nscm:\n  root: ../repos\n  git:\n    fetch: 300\npages: []\n',
      [LOCAL]: 'scm:\n  root: D:/work\n'
    })
    expect(r.diagnostics).toEqual([])
    expect(r.project?.scm).toEqual({ root: 'D:/work', open: [], git: { fetch: 300 } })
  })

  it('scm.open は config.yaml の分にローカルの分を足す', async () => {
    const r = await loadFiles({
      [CONFIG]:
        'version: 1\nscm:\n  open:\n    - label: VS Code\n      icon: code\n      sh: code .\n      bat: code .\npages: []\n',
      [LOCAL]: 'scm:\n  open:\n    - label: Fork\n      sh: open -a Fork .\n'
    })
    expect(r.diagnostics).toEqual([])
    expect(r.project?.scm?.open).toEqual([
      { label: 'VS Code', icon: 'code', scripts: { sh: 'code .', bat: 'code .' } },
      { label: 'Fork', icon: undefined, scripts: { sh: 'open -a Fork .' } }
    ])
  })

  it('scm.open の行に label かコマンドが無ければ、その行を飛ばして知らせる', async () => {
    const r = await loadFiles({
      [CONFIG]:
        'version: 1\nscm:\n  open:\n    - label: A\n    - sh: x\n    - x\n    - label: B\n      sh: b\n      cwd: y\npages: []\n'
    })
    expect(r.diagnostics.map((d) => [d.level, d.message])).toEqual([
      ['error', expect.stringContaining('scm.open')],
      ['error', expect.stringContaining('scm.open')],
      ['error', expect.stringContaining('scm.open')],
      ['warning', expect.stringContaining('cwd')]
    ])
    expect(r.project?.scm?.open.map((o) => o.label)).toEqual(['B'])
  })

  it('scm の形が違う・fetch が負・知らないキーを知らせる', async () => {
    const r = await loadFiles({
      [CONFIG]: 'version: 1\nscm:\n  root: [x]\n  svn: {}\n  git:\n    fetch: -1\npages: []\n',
      [LOCAL]: 'scm: x\n'
    })
    expect(r.diagnostics.map((d) => [d.level, d.message])).toEqual([
      ['warning', expect.stringContaining('svn')],
      ['error', expect.stringContaining('root')],
      ['error', expect.stringContaining('fetch')],
      ['error', expect.stringContaining('scm')]
    ])
    expect(r.project?.scm).toEqual({ root: undefined, open: [], git: { fetch: undefined } })
  })
})
