import { EXAMPLES } from './examples'
import type { Cheat, Example } from './examples'

// 英語のヘルプの書き方の例。キーと並びは examples.ts（日本語）に合わせる。
// 見本のボタンは、yaml をビルドのときに読み込んだ項目から描く（→ exampleItems.ts）

export const EXAMPLES_EN = {
  exec: {
    yaml: `- bat: build.bat
  label: Build
  icon: hammer`
  },
  execOptions: {
    yaml: `- sh: |
    ./setup.sh
    ./build.sh --release
  label: Release build
  cwd: tools
  env:
    BUILD_MODE: release
  confirm: Run the release build?`
  },
  execScripts: {
    yaml: `- powershell: |
    $files = Get-ChildItem -File
    Write-Output "Files: $($files.Count)"
  label: Count files
- python: |
    import platform
    print(f"Python {platform.python_version()}")
  label: Python version`
  },
  open: {
    yaml: `- open: docs
  label: Documents
  icon: folder-open
- open: \${launcherDir}/README.md
  icon: file-text`
  },
  office: {
    yaml: `- excel: docs/spec.xlsx
  readonly: true
- powerpoint: docs/overview.pptx
- word: docs/manual.docx`
  },
  url: {
    yaml: `- url: https://www.google.com/search
  params:
    q: WorkLauncher how to
  label: Search
  icon: search`
  },
  function: {
    yaml: `- function: openLogFolder
  label: Open logs
  icon: scroll-text`
  },
  embed: {
    yaml: `- md: |
    **Before building**, connect to the VPN. See [setup.md](docs/setup.md)
- html: |
    <span style="color: #cf222e">Careful: production</span>`
  },
  details: {
    yaml: `- details: About the old steps
  text: |
    These are the steps used until 2025.
    They are no longer used.
- details: For administrators
  expanded: true
  frame: true
  items:
    - note: Only administrators use these
    - { bat: setup.bat, label: Set up }`
  },
  alert: {
    yaml: `- note: Note. Something to know even when skimming
- tip: Tip. Something that makes the work easier
- important: Important. Something needed to reach the goal
- warning: Warning. Something that needs attention right away
- caution: Caution. The risks of an action`
  },
  alertMd: {
    yaml: `- md: |
    > [!WARNING]
    > This deletes production data. Take a [backup](docs/backup.md) **before you run it**.`
  },
  layout: {
    yaml: `- heading: Build
- { bat: build.bat, label: Build }
- { bat: test.bat, label: Test }
- break
- { bat: clean.bat }
- heading: Documents
- { open: docs, label: Documents }`
  },
  group: {
    yaml: `- group: # no heading
  items:
    - { bat: build.bat, label: Build }
    - { bat: test.bat, label: Test }
- group: Documents
  icon: folder
  items:
    - { open: docs, label: Documents }`
  },
  buttons: {
    yaml: `- buttons:
    - excel: docs/estimate.xlsx
      readonly: true
    - excel: docs/estimate.xlsx
      label: ''
      icon: pencil-line
      tooltip: Open for editing`
  },
  select: {
    yaml: `- select: target
  label: Target
  options:
    - dev
    - { label: Production, value: prod }
  remember: true
- sh: ./deploy.sh \${select:target}
  label: Deploy
  confirm: Deploy to \${select:target}?`
  },
  radio: {
    yaml: `- radio: mode
  label: Mode
  options: [debug, release]
  default: release
- sh: ./build.sh \${select:mode}
  label: Build`
  },
  checkbox: {
    yaml: `- checkbox: dry
  label: Dry run
  on: --dry-run
  off: ''
  default: true
- sh: ./deploy.sh \${select:dry}
  label: Deploy`
  },
  slider: {
    yaml: `- slider: volume
  label: Volume
  min: 0
  max: 100
  step: 5
  default: 50
  input: true
- slider: log-level
  label: Log
  options: [low, middle, high]
  default: middle
- sh: ./play.sh \${select:volume} \${select:log-level}
  label: Play`
  },
  when: {
    yaml: `- radio: mode
  label: Mode
  options: [debug, release]
- group: Debug
  disabledWhen: { mode: release }
  items:
    - checkbox: log
      label: Keep a log
    - sh: ./debug.sh
      label: Debug run
      enabledWhen: { log: true }`
  },
  reset: {
    yaml: `- group: Debug
  id: debug-tools
  items:
    - select: log-level
      label: Log level
      options: [low, middle, high]
      default: middle
    - checkbox: log-file
      label: Also to a file
    - reset: debug-tools`
  }
} satisfies Record<keyof typeof EXAMPLES, Example>

export const ITEM_CHEATS_EN: Cheat[] = [
  {
    name: 'bat',
    note: 'Run with cmd\n(Windows)',
    yaml: '- { bat: build.bat, label: Build }',
    more: [
      {
        yaml: `- bat: |
    cd docs
    dir
  label: Documents`
      }
    ]
  },
  {
    name: 'sh',
    note: 'Run with bash',
    yaml: '- { sh: ./build.sh, label: Build }'
  },
  {
    name: 'powershell',
    note: 'Run with PowerShell',
    yaml: '- { powershell: Get-Date, label: Date }'
  },
  {
    name: 'python',
    note: 'Run with Python',
    yaml: '- { python: main.py, label: Run }'
  },
  {
    name: 'open',
    note: 'Open a file or folder',
    yaml: '- open: docs'
  },
  {
    name: 'excel',
    also: ['powerpoint', 'word'],
    note: 'Open in Office',
    yaml: '- excel: docs/spec.xlsx'
  },
  {
    name: 'url',
    note: 'Open in the browser',
    yaml: '- url: https://example.com'
  },
  {
    name: 'function',
    note: 'Call a JS function',
    yaml: '- function: openLogFolder'
  }
]

export const ELEMENT_CHEATS_EN: Cheat[] = [
  {
    name: 'select',
    note: 'Drop-down',
    yaml: '- select: target\n  options: [dev, prod]'
  },
  {
    name: 'radio',
    note: 'Pick one in a row',
    yaml: '- radio: mode\n  options: [debug, release]'
  },
  {
    name: 'checkbox',
    note: 'Off by default',
    yaml: '- checkbox: dry\n  label: Dry run'
  },
  {
    name: 'slider',
    note: 'A number or choices, by dragging',
    yaml: '- slider: volume\n  min: 0\n  max: 100'
  }
]

export const LAYOUT_CHEATS_EN: Cheat[] = [
  {
    name: 'heading',
    note: 'Heading',
    yaml: '- heading: Build'
  },
  {
    name: 'break',
    note: 'Line break here',
    yaml: `- { bat: a.bat }
- break
- { bat: b.bat }`
  },
  {
    name: 'group',
    note: 'Draw a frame',
    yaml: `- group: Documents
  items:
    - open: docs`
  },
  {
    name: 'buttons',
    note: 'Join buttons',
    yaml: `- buttons:
    - { bat: build.bat, label: Build }
    - { bat: test.bat, label: Test }`
  },
  {
    name: 'details',
    note: 'Collapsible',
    yaml: `- details: Old steps
  text: No longer used`
  },
  {
    name: 'note',
    also: ['tip', 'important', 'warning', 'caution'],
    note: 'Colored notice',
    yaml: '- note: The build takes about 10 minutes'
  },
  {
    name: 'md',
    note: 'Markdown text',
    yaml: '- md: "**Bold** text"'
  },
  {
    name: 'html',
    note: 'HTML text',
    yaml: '- html: <b>Note</b>'
  }
]

export const MEDIA_CHEATS_EN: Cheat[] = [
  {
    name: 'image',
    note: 'Show an image',
    yaml: `- image: launcher/img/diagram.png
  width: 50%`,
    preview: 'Image: launcher/img/diagram.png (shown at half the page width)'
  },
  {
    name: 'gallery',
    note: 'Show the images and videos in a folder',
    yaml: `- gallery: docs/screenshots
  layout: justified`
  },
  {
    name: 'sounds',
    note: 'List and play the audio files in a folder',
    yaml: `- sounds: assets/audio`
  }
]
