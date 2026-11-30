// git 項目の、コマンドの組み立てと出力の読み方（仕様は docs/config.md 3.11）。
// 画面とメインの両方から使うため、node: モジュールに依存させない

/** git 項目に並べるリポジトリ */
export interface GitRepo {
  url: string
  /** クローンする先（scm.root からの相対）。無ければ URL から作る（repoDirName） */
  dir?: string
  /** 初めてクローンするときのブランチ。無ければサーバーの既定のブランチ */
  branch?: string
  label?: string
}

/** 画面から頼める、コンソールに出して動かす操作 */
export const GIT_RUN_ACTIONS = ['clone', 'pull', 'reset', 'resetClean', 'checkout'] as const
export type GitRunAction = (typeof GIT_RUN_ACTIONS)[number]

/** 画面から頼める開く先（web はリポジトリのページ、ほかはクローンしたフォルダ） */
export const GIT_OPEN_TARGETS = ['web', 'folder', 'terminal', 'vscode'] as const
export type GitOpenTarget = (typeof GIT_OPEN_TARGETS)[number]

/** 1つのリポジトリの状態 */
export interface GitRepoStatus {
  /** クローンする先の絶対パス */
  dir: string
  /** missing: フォルダが無い / notRepo: フォルダはあるが git のリポジトリでない */
  state: 'missing' | 'notRepo' | 'ok' | 'error'
  branch?: string
  /** ブランチでなくコミットを取り出している */
  detached?: boolean
  /** 追いかけるサーバーのブランチ（origin/main など） */
  upstream?: string
  ahead?: number
  behind?: number
  /** 変更したファイルの数（追跡していないファイルも数える） */
  changes?: number
  error?: string
  /** fetch に失敗したときの理由（状態はそれまでの値で出す） */
  fetchError?: string
}

/** scm.root の既定。作業フォルダと並べてクローンする */
export const DEFAULT_SCM_ROOT = '..'

/** scm.git.fetch の既定（秒）。0 なら fetch しない（既定は取りに行かない） */
export const DEFAULT_FETCH_INTERVAL = 0

/** 手元の状態を取り直す間隔（ms）。ネットに出ないので短くてよい */
export const LOCAL_STATUS_INTERVAL = 10_000

/**
 * URL から、git clone と同じクローン先のフォルダ名を作る。
 * `https://github.com/org/app.git`・`git@github.com:org/app.git`・`../app/` のどれも `app`
 */
export function repoDirName(url: string): string {
  const last = url
    .trim()
    .replace(/[\\/]+$/, '')
    .split(/[\\/:]/)
    .pop()
  return (last ?? '').replace(/\.git$/i, '') || 'repo'
}

/** 表に出す名前。label → dir の最後のフォルダ → URL から作った名前 */
export function repoName(repo: GitRepo): string {
  return repo.label ?? (repo.dir ? repoDirName(repo.dir) : repoDirName(repo.url))
}

/**
 * クローン元の URL から、ブラウザで開くリポジトリのページを作る。HTTPS・SSH（`git@host:path`・`ssh://`）・
 * `git://` のどれでも `https://host/path` にする。ローカルのパスなど作れないときは undefined
 */
export function repoWebUrl(url: string): string | undefined {
  const u = url.trim()
  let host: string
  let path: string
  const scp = /^(?:[^@/\s]+@)?([^:/\s]+):(?!\/)(.+)$/.exec(u)
  const full = /^(?:https?|ssh|git(?:\+ssh)?):\/\/(?:[^@/]+@)?([^/:]+)(?::\d+)?\/(.+)$/i.exec(u)
  if (full) [, host, path] = full
  else if (scp && !/^[a-z]$/i.test(scp[1]))
    [, host, path] = scp // C:\… は Windows のパス
  else return undefined
  path = path.replace(/\/+$/, '').replace(/\.git$/i, '')
  // Azure DevOps の SSH（ssh.dev.azure.com:v3/組織/プロジェクト/リポジトリ）はページの形が違う
  const azure = /^v3\/([^/]+)\/([^/]+)\/([^/]+)$/.exec(path)
  if (/^(ssh\.)?dev\.azure\.com$/i.test(host) && azure) {
    return `https://dev.azure.com/${azure[1]}/${azure[2]}/_git/${azure[3]}`
  }
  return `https://${host}/${path}`
}

/** よく使うサービスの名前（ホスト名 → 画面に出す名前） */
const HOSTS: [RegExp, string][] = [
  [/(^|\.)github\.com$/i, 'GitHub'],
  [/(^|\.)gitlab\.com$/i, 'GitLab'],
  [/(^|\.)bitbucket\.org$/i, 'Bitbucket'],
  [/(^|\.)(dev\.azure\.com|visualstudio\.com)$/i, 'Azure DevOps']
]

/** ページを開く先の名前。よく使うサービスはその名前（GitHub など）、ほかはホスト名 */
export function repoHostName(webUrl: string): string {
  const host = /^https:\/\/([^/]+)/.exec(webUrl)?.[1] ?? webUrl
  return HOSTS.find(([re]) => re.test(host))?.[1] ?? host
}

/** `git status --porcelain=v2 --branch` の出力を読む */
export function parseStatus(text: string): Omit<GitRepoStatus, 'dir' | 'state'> {
  const r: Omit<GitRepoStatus, 'dir' | 'state'> = { changes: 0 }
  for (const line of text.split(/\r?\n/)) {
    if (line.startsWith('# branch.head ')) {
      const head = line.slice('# branch.head '.length)
      if (head === '(detached)') r.detached = true
      else r.branch = head
    } else if (line.startsWith('# branch.upstream ')) {
      r.upstream = line.slice('# branch.upstream '.length)
    } else if (line.startsWith('# branch.ab ')) {
      const m = /\+(\d+) -(\d+)/.exec(line)
      if (m) {
        r.ahead = Number(m[1])
        r.behind = Number(m[2])
      }
    } else if (line !== '' && !line.startsWith('#')) {
      r.changes!++
    }
  }
  return r
}

/** detached のときに出す、取り出しているコミット（`git rev-parse --short HEAD`） */
export const HEAD_COMMAND = ['rev-parse', '--short', 'HEAD']

export const STATUS_COMMAND = ['status', '--porcelain=v2', '--branch']

export const FETCH_COMMAND = ['fetch', '--prune', '--quiet']

export const BRANCHES_COMMAND = ['for-each-ref', '--format=%(refname:short)', 'refs/heads']

/** `git for-each-ref --format=%(refname:short) refs/heads` の出力から、手元のブランチを並べる */
export function parseBranches(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
}

/**
 * 操作ごとに動かす git のコマンド（引数の並びを順に動かし、失敗したらそこで止める）と、その作業フォルダ。
 * dir はクローンする先の絶対パス。クローンは親フォルダで動かし、ほかはリポジトリのフォルダで動かす。
 * branch は checkout で切り替える先
 */
export function gitRunCommands(
  action: GitRunAction,
  repo: GitRepo,
  dir: string,
  branch?: string
): { cwd: string; commands: string[][] } {
  const inRepo = (...commands: string[][]): { cwd: string; commands: string[][] } => ({
    cwd: dir,
    commands
  })
  switch (action) {
    case 'clone': {
      const name = dir.split(/[\\/]/).filter(Boolean).pop() ?? dir
      const parent = dir.slice(0, dir.length - name.length).replace(/[\\/]+$/, '') || dir
      return {
        cwd: parent,
        commands: [
          ['git', 'clone', ...(repo.branch ? ['--branch', repo.branch] : []), '--', repo.url, name]
        ]
      }
    }
    case 'pull':
      return inRepo(['git', 'pull'])
    case 'reset':
      return inRepo(['git', 'fetch', '--prune'], ['git', 'reset', '--hard', '@{upstream}'])
    case 'resetClean':
      // -x は付けない（node_modules など、無視するファイルは残す）
      return inRepo(
        ['git', 'fetch', '--prune'],
        ['git', 'reset', '--hard', '@{upstream}'],
        ['git', 'clean', '-fd']
      )
    case 'checkout':
      return inRepo(['git', 'checkout', branch ?? ''])
  }
}

/** コンソールに出す、コマンドの見た目（空白を含む引数は " で囲む） */
export function commandLine(args: string[]): string {
  return args
    .map((a) => (/[\s"]/.test(a) || a === '' ? `"${a.replaceAll('"', '\\"')}"` : a))
    .join(' ')
}

/** git が入力（パスワードなど）を待って止まらないようにする環境変数 */
export const GIT_ENV = { GIT_TERMINAL_PROMPT: '0' }
