import { commandLine, gitRunCommands, LOG_COMMAND, repoName } from '../../../src/core/git/git'
import type { GitCommit, GitRepo, GitRepoStatus, GitRunAction } from '../../../src/core/git/git'
import type { Lang } from '../../../src/core/i18n'
import type { RunEvent } from '../../../src/core/ipc/contract'
import { folderName } from '../../../src/core/shared/paths'
import type { Item } from '../../../src/core/page/types'
import { DEMO_WORK_DIR } from './demo'

// 体験ページの「git」タブ。アプリの git の表（GitTable）をそのまま描き、window.launcher の git の呼び出しに
// 仮の状態を返す。操作はコンソールに仮の出力を流し、終わったら状態を変える（ページを開き直すと元に戻る）

type GitItem = Extract<Item, { kind: 'git' }>

const REPOS: GitRepo[] = [
  { url: 'https://github.com/example/backend.git' },
  { url: 'git@github.com:example/frontend.git', dir: 'web', label: 'frontend' },
  { url: 'https://github.com/example/docs.git' }
]

const TOOL_SH = 'command -v code >/dev/null && code . || open -a "Visual Studio Code" .'
const TOOL_BAT = 'code .'

/** ページの items の git 項目の書き方。git タブを開いたときに見せる */
const tabYaml = (title: string, items: string): string => `# ${items}
- git: ${title}
  repos:
    - url: https://github.com/example/backend.git
    - url: git@github.com:example/frontend.git
      dir: web
      label: frontend
    - url: https://github.com/example/docs.git`

/** scm.open の1つの書き方。ツールのボタンを押したときに見せる */
const toolYaml = (label: string): string => `- label: ${label}
  icon: code
  sh: ${TOOL_SH}
  bat: ${TOOL_BAT}`

/** 体験ページの git の表と、その設定の書き方 */
export const GIT_DEMO: Record<
  Lang,
  { item: GitItem; yaml: string; toolLabel: string; toolYaml: string }
> = {
  ja: {
    item: { kind: 'git', title: 'リポジトリ', repos: REPOS },
    yaml: tabYaml('リポジトリ', 'ページの items'),
    toolLabel: 'VS Code で開く',
    toolYaml: toolYaml('VS Code で開く')
  },
  en: {
    item: { kind: 'git', title: 'Repositories', repos: REPOS },
    yaml: tabYaml('Repositories', 'items of a page'),
    toolLabel: 'Open in VS Code',
    toolYaml: toolYaml('Open in VS Code')
  }
}

type RepoState = Omit<GitRepoStatus, 'dir'> & { branches: string[] }

const initial = (): RepoState[] => [
  {
    state: 'ok',
    branch: 'main',
    upstream: 'origin/main',
    ahead: 0,
    behind: 2,
    changes: 0,
    branches: ['main', 'feature/login']
  },
  {
    state: 'ok',
    branch: 'develop',
    upstream: 'origin/develop',
    ahead: 1,
    behind: 0,
    changes: 3,
    branches: ['develop', 'main']
  },
  { state: 'missing', branches: [] }
]

/**
 * 押したときに体験ページへ知らせること（吹き出しの中身は TryLauncher で作る）。
 * yaml は押したものの書き方、commands はアプリが動かすコマンド（押した側の吹き出しに添える。無ければ添えない）
 */
export type GitDemoEvent = (
  | { type: 'run'; action: GitRunAction; branch?: string }
  | { type: 'open'; target: string; url: string }
  | { type: 'tool' }
  | { type: 'log' }
) & { name: string; yaml?: string; commands?: string[] }

/** 履歴を取るコマンドの見た目（日時と出力の形の指定は略す） */
const logLine = (all: boolean): string =>
  `${commandLine(['git', ...LOG_COMMAND.slice(0, 4)])} --date=… --format=…${all ? ' --all' : ''}`

/** リポジトリのフォルダ（scm.root の既定 .. なので、作業フォルダと並べる） */
function repoDir(repo: GitRepo, platform: string): string {
  const sep = platform === 'win32' ? '\\' : '/'
  const parent = DEMO_WORK_DIR[platform].replace(/[\\/][^\\/]+$/, '')
  return `${parent}${sep}${repo.dir ?? repoName({ url: repo.url })}`
}

/** 実行の知らせ（開始の中身）・出す行・終わったときの処理を受けて、仮の実行を始める */
type FakeRun = (
  start: Omit<Extract<RunEvent, { type: 'start' }>, 'type' | 'runId'>,
  lines: string[],
  onExit: () => void
) => number

const OUTPUT: Record<GitRunAction, (head: string, name: string, branch?: string) => string[]> = {
  clone: (_, name) => [`Cloning into '${name}'...`, 'done.'],
  pull: () => [
    'Updating 1a2b3c4..5d6e7f8',
    'Fast-forward',
    ' src/api.ts | 12 ++++++++----',
    ' 1 file changed, 8 insertions(+), 4 deletions(-)'
  ],
  reset: (head) => [`HEAD is now at 5d6e7f8 ${head}`],
  resetClean: (head) => [`HEAD is now at 5d6e7f8 ${head}`, 'Removing tmp/'],
  checkout: (_, __, branch) => [`Switched to branch '${branch}'`]
}

/** 操作が終わったあとの状態 */
function after(s: RepoState, action: GitRunAction, branch?: string): RepoState {
  switch (action) {
    case 'clone':
      return {
        state: 'ok',
        branch: 'main',
        upstream: 'origin/main',
        ahead: 0,
        behind: 0,
        changes: 0,
        branches: ['main']
      }
    case 'pull':
      return { ...s, behind: 0 }
    case 'reset':
    case 'resetClean':
      return { ...s, ahead: 0, behind: 0, changes: 0 }
    case 'checkout':
      return { ...s, branch, upstream: `origin/${branch}`, ahead: 0, behind: 0 }
  }
}

/**
 * 履歴の見本の1つのリポジトリ。commits は新しい順（子が親より先）。
 * いまのブランチの先は、origin/<branch> から behind 件戻り、ahead が1以上なら aheadCommit に進めたところにする。
 * 全ブランチでないときは HEAD からたどれるコミットだけ、全ブランチではどれかの ref からたどれるコミットを出す
 */
interface DemoHistory {
  commits: { id: string; parents: string[]; author: 0 | 1; date: string }[]
  /** 件名（id → 言語ごと） */
  subjects: Record<string, Record<Lang, string>>
  /** いまのブランチでないときの、手元のブランチの先 */
  branches: Record<string, string>
  remotes: Record<string, string>
  tags: Record<string, string>
  /** 手元にだけあるコミット（ahead のとき、いまのブランチの先になる） */
  aheadCommit?: string
}

const sub = (ja: string, en: string): Record<Lang, string> => ({ ja, en })

/** backend: サーバーの main が2件進んでいる（behind）。サーバーにだけある作業中のブランチもある */
const BACKEND: DemoHistory = {
  commits: [
    { id: 'a1b2c3d', parents: ['e4f5a6b'], author: 1, date: '2026-12-01 10:15' },
    { id: 'e4f5a6b', parents: ['5d6e7f8'], author: 1, date: '2026-11-30 14:20' },
    { id: 'c7d8e9f', parents: ['0a1b2c3'], author: 0, date: '2026-11-29 16:00' },
    { id: '0a1b2c3', parents: ['3f4e5d6'], author: 0, date: '2026-11-29 11:30' },
    { id: '5d6e7f8', parents: ['9c8b7a6'], author: 0, date: '2026-11-28 17:42' },
    { id: '9c8b7a6', parents: ['3f4e5d6', '7a8b9c0'], author: 0, date: '2026-11-28 16:10' },
    { id: '3f4e5d6', parents: ['2e3d4c5'], author: 1, date: '2026-11-27 11:05' },
    { id: '7a8b9c0', parents: ['6b5a4f3'], author: 1, date: '2026-11-26 15:30' },
    { id: '6b5a4f3', parents: ['2e3d4c5'], author: 1, date: '2026-11-25 10:20' },
    { id: '2e3d4c5', parents: ['1d2c3b4'], author: 0, date: '2026-11-20 09:00' },
    { id: '1d2c3b4', parents: [], author: 0, date: '2026-11-18 18:00' }
  ],
  subjects: {
    a1b2c3d: sub('タイムアウトを 30 秒にする', 'Set the timeout to 30 seconds'),
    e4f5a6b: sub('ログに要求の ID を出す', 'Log the request ID'),
    c7d8e9f: sub('検索の結果を並べ替える', 'Sort the search results'),
    '0a1b2c3': sub('検索の API を足す', 'Add the search API'),
    '5d6e7f8': sub('ログインの文言を直す', 'Fix the login message'),
    '9c8b7a6': sub("Merge branch 'feature/login'", "Merge branch 'feature/login'"),
    '3f4e5d6': sub('API のエラーを画面に出す', 'Show API errors to the user'),
    '7a8b9c0': sub('ログインの画面を足す', 'Add the login screen'),
    '6b5a4f3': sub('ログインの API を足す', 'Add the login API'),
    '2e3d4c5': sub('README を書く', 'Write the README'),
    '1d2c3b4': sub('最初のコミット', 'First commit')
  },
  branches: { main: '5d6e7f8', 'feature/login': '7a8b9c0' },
  remotes: {
    'origin/main': 'a1b2c3d',
    'origin/feature/login': '7a8b9c0',
    'origin/feature/search': 'c7d8e9f'
  },
  tags: { 'v0.1.0': '2e3d4c5' }
}

/** frontend: 手元にだけあるコミットが1件（ahead）。main には develop にない直しがあり、サーバーにだけあるブランチもある */
const FRONTEND: DemoHistory = {
  commits: [
    { id: 'f1e2d3c', parents: ['b1c2d3e'], author: 0, date: '2026-12-02 18:05' },
    { id: 'd4c3b2a', parents: ['b3c4d5e'], author: 1, date: '2026-12-01 09:40' },
    { id: 'e9d8c7b', parents: ['b2c3d4e'], author: 1, date: '2026-11-30 15:00' },
    { id: 'b1c2d3e', parents: ['b2c3d4e'], author: 0, date: '2026-11-29 13:00' },
    { id: 'b2c3d4e', parents: ['b3c4d5e'], author: 0, date: '2026-11-27 10:00' },
    { id: 'b3c4d5e', parents: ['b4c5d6e'], author: 1, date: '2026-11-24 17:30' },
    { id: 'b4c5d6e', parents: [], author: 0, date: '2026-11-20 11:00' }
  ],
  subjects: {
    f1e2d3c: sub('ヘッダーの色を変える', 'Change the header color'),
    d4c3b2a: sub('本番の API の URL を直す', 'Fix the production API URL'),
    e9d8c7b: sub('ダークモードの色を決める', 'Pick the dark mode colors'),
    b1c2d3e: sub('ログインの画面を API につなぐ', 'Connect the login screen to the API'),
    b2c3d4e: sub('画面の部品を分ける', 'Split the UI components'),
    b3c4d5e: sub('ビルドの設定を足す', 'Add the build settings'),
    b4c5d6e: sub('最初のコミット', 'First commit')
  },
  branches: { develop: 'f1e2d3c', main: 'd4c3b2a' },
  remotes: {
    'origin/develop': 'b1c2d3e',
    'origin/main': 'd4c3b2a',
    'origin/feature/dark-mode': 'e9d8c7b'
  },
  tags: { 'v0.1.0': 'b3c4d5e' },
  aheadCommit: 'f1e2d3c'
}

/** docs: クローンしたあとに見る。サーバーにだけある直しのブランチがある */
const DOCS: DemoHistory = {
  commits: [
    { id: 'c1d2e3f', parents: ['a2b3c4d'], author: 1, date: '2026-11-26 12:00' },
    { id: 'f2e3d4c', parents: ['a2b3c4d'], author: 0, date: '2026-11-25 09:30' },
    { id: 'a2b3c4d', parents: ['a3b4c5d'], author: 0, date: '2026-11-21 16:45' },
    { id: 'a3b4c5d', parents: [], author: 0, date: '2026-11-19 10:00' }
  ],
  subjects: {
    c1d2e3f: sub('誤字を直す', 'Fix typos'),
    f2e3d4c: sub('使い方の章を足す', 'Add the usage chapter'),
    a2b3c4d: sub('目次を作る', 'Make the table of contents'),
    a3b4c5d: sub('最初のコミット', 'First commit')
  },
  branches: { main: 'f2e3d4c' },
  remotes: { 'origin/main': 'f2e3d4c', 'origin/fix/typo': 'c1d2e3f' },
  tags: {}
}

const HISTORIES = [BACKEND, FRONTEND, DOCS]

/** 件名の見本の先頭（リセットの出力に使う） */
const HEAD_SUBJECT = BACKEND.subjects['5d6e7f8']

/** 履歴の見本。いまのブランチと ahead・behind に合わせ、all なら全ブランチを混ぜる */
function demoLog(index: number, s: RepoState, lang: Lang, all: boolean): GitCommit[] {
  const hist = HISTORIES[index]
  const byId = new Map(hist.commits.map((c) => [c.id, c]))
  const current = s.branch ?? 'main'
  let tip = hist.remotes[`origin/${current}`] ?? hist.branches[current]
  for (let i = 0; i < (s.behind ?? 0) && byId.get(tip)?.parents[0]; i++)
    tip = byId.get(tip)!.parents[0]
  if ((s.ahead ?? 0) > 0 && hist.aheadCommit) tip = hist.aheadCommit
  const locals = { ...hist.branches }
  delete locals[current]

  const reach = (starts: string[]): Set<string> => {
    const seen = new Set<string>()
    const stack = [...starts]
    while (stack.length) {
      const id = stack.pop()!
      if (seen.has(id)) continue
      seen.add(id)
      stack.push(...(byId.get(id)?.parents ?? []))
    }
    return seen
  }
  const shown = reach(
    all
      ? [tip, ...Object.values(locals), ...Object.values(hist.remotes), ...Object.values(hist.tags)]
      : [tip]
  )

  const refsAt = (id: string): GitCommit['refs'] => [
    ...(id === tip ? [{ name: current, kind: 'head' as const }] : []),
    ...Object.entries(locals)
      .filter(([, at]) => at === id)
      .map(([name]) => ({ name, kind: 'branch' as const })),
    ...Object.entries(hist.remotes)
      .filter(([, at]) => at === id)
      .map(([name]) => ({ name, kind: 'remote' as const })),
    ...Object.entries(hist.tags)
      .filter(([, at]) => at === id)
      .map(([name]) => ({ name, kind: 'tag' as const }))
  ]
  const authors = lang === 'ja' ? ['佐藤', '鈴木'] : ['Alice', 'Bob']
  const h = (x: string): string => x.padEnd(40, '0')
  return hist.commits
    .filter((c) => shown.has(c.id))
    .map((c) => ({
      hash: h(c.id),
      parents: c.parents.map(h),
      refs: refsAt(c.id),
      subject: hist.subjects[c.id][lang],
      author: authors[c.author],
      date: c.date
    }))
}

/** window.launcher に足す git の呼び出し。状態はこの関数を呼ぶたびに作り直す */
export function fakeGit(deps: {
  platform(): string
  lang: Lang
  run: FakeRun
  notify(event: GitDemoEvent): void
}): Record<string, unknown> {
  let repos = initial()
  const at = (index: number): { repo: GitRepo; s: RepoState; dir: string } => ({
    repo: REPOS[index],
    s: repos[index],
    dir: repoDir(REPOS[index], deps.platform())
  })
  const name = (index: number): string => repoName(REPOS[index])
  return {
    gitStatus: async () => ({
      repos: repos.map((r, i): GitRepoStatus => {
        const { branches, ...s } = r
        void branches
        return { ...s, dir: at(i).dir }
      })
    }),
    gitRun: async (
      _page: string,
      path: number[],
      index: number,
      action: GitRunAction,
      branch?: string
    ) => {
      const { repo, dir } = at(index)
      const { cwd, commands } = gitRunCommands(action, repo, dir, branch)
      deps.notify({
        type: 'run',
        action,
        name: name(index),
        branch,
        commands: commands.map(commandLine)
      })
      const platform = deps.platform()
      const runId = deps.run(
        {
          label: name(index),
          pageId: 'git',
          path,
          kind: platform === 'win32' ? 'bat' : 'sh',
          cwd,
          script: commands.map(commandLine).join('\n')
        },
        OUTPUT[action](HEAD_SUBJECT[deps.lang], folderName(dir), branch),
        () => {
          repos = repos.map((r, i) => (i === index ? after(r, action, branch) : r))
        }
      )
      return { runId }
    },
    gitBranches: async (_page: string, _path: number[], index: number) => ({
      branches: repos[index].branches
    }),
    gitLog: async (_page: string, _path: number[], index: number, all?: boolean) => {
      deps.notify({ type: 'log', name: name(index), commands: [logLine(all === true)] })
      return { commits: demoLog(index, repos[index], deps.lang, all === true) }
    },
    gitOpen: async (_page: string, _path: number[], index: number, target: string) => {
      const { repo, dir } = at(index)
      const url = repo.url.replace(/^git@([^:]+):/, 'https://$1/').replace(/\.git$/, '')
      const win = deps.platform() === 'win32'
      // ターミナルだけはアプリがコマンドで開く（フォルダ・ページは OS に開いてもらう）
      const terminal = win ? ['wt.exe', '-d', dir] : ['open', '-a', 'Terminal', dir]
      deps.notify({
        type: 'open',
        target,
        name: name(index),
        url: target === 'web' ? url : dir,
        commands: target === 'terminal' ? [commandLine(terminal)] : undefined
      })
      return {}
    },
    gitTool: async (_page: string, _path: number[], index: number) => {
      const command = deps.platform() === 'win32' ? TOOL_BAT : TOOL_SH
      deps.notify({
        type: 'tool',
        name: name(index),
        yaml: GIT_DEMO[deps.lang].toolYaml,
        commands: [command]
      })
      return {}
    }
  }
}
