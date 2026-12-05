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
const LOG_LINE = `${commandLine(['git', ...LOG_COMMAND.slice(0, 4)])} --date=… --format=…`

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

/** 履歴の見本の件名（新しい順） */
const SUBJECTS: Record<Lang, string[]> = {
  ja: [
    'ログインの文言を直す',
    "Merge branch 'feature/login'",
    'API のエラーを画面に出す',
    'ログインの画面を足す',
    'ログインの API を足す',
    'README を書く',
    '最初のコミット'
  ],
  en: [
    'Fix the login message',
    "Merge branch 'feature/login'",
    'Show API errors to the user',
    'Add the login screen',
    'Add the login API',
    'Write the README',
    'First commit'
  ]
}

/** 履歴の見本（ブランチを1本取り込んだ形）。いまのブランチを HEAD にする */
function demoLog(branch: string, lang: Lang): GitCommit[] {
  const [a, b] = lang === 'ja' ? ['佐藤', '鈴木'] : ['Alice', 'Bob']
  const [s0, s1, s2, s3, s4, s5, s6] = SUBJECTS[lang]
  const c = (
    hash: string,
    parents: string[],
    subject: string,
    author: string,
    date: string,
    refs: GitCommit['refs'] = []
  ): GitCommit => ({ hash: hash.padEnd(40, '0'), parents, refs, subject, author, date })
  const h = (x: string): string => x.padEnd(40, '0')
  return [
    c('5d6e7f8', [h('9c8b7a6')], s0, a, '2026-11-28 17:42', [
      { name: branch, kind: 'head' },
      { name: `origin/${branch}`, kind: 'remote' }
    ]),
    c('9c8b7a6', [h('3f4e5d6'), h('7a8b9c0')], s1, a, '2026-11-28 16:10'),
    c('3f4e5d6', [h('2e3d4c5')], s2, b, '2026-11-27 11:05'),
    c('7a8b9c0', [h('6b5a4f3')], s3, b, '2026-11-26 15:30', [
      { name: 'feature/login', kind: 'branch' }
    ]),
    c('6b5a4f3', [h('2e3d4c5')], s4, b, '2026-11-25 10:20'),
    c('2e3d4c5', [h('1d2c3b4')], s5, a, '2026-11-20 09:00', [{ name: 'v0.1.0', kind: 'tag' }]),
    c('1d2c3b4', [], s6, a, '2026-11-18 18:00')
  ]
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
        OUTPUT[action](SUBJECTS[deps.lang][0], folderName(dir), branch),
        () => {
          repos = repos.map((r, i) => (i === index ? after(r, action, branch) : r))
        }
      )
      return { runId }
    },
    gitBranches: async (_page: string, _path: number[], index: number) => ({
      branches: repos[index].branches
    }),
    gitLog: async (_page: string, _path: number[], index: number) => {
      deps.notify({ type: 'log', name: name(index), commands: [LOG_LINE] })
      return { commits: demoLog(repos[index].branch ?? 'main', deps.lang) }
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
