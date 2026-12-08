import { execFile, spawn } from 'node:child_process'
import { existsSync, realpathSync } from 'node:fs'
import { mkdir } from 'node:fs/promises'
import { basename } from 'node:path'
import { promisify } from 'node:util'
import {
  BRANCHES_COMMAND,
  commandLine,
  DEFAULT_SCM_ROOT,
  FETCH_COMMAND,
  GIT_ENV,
  GIT_OPEN_TARGETS,
  GIT_RUN_ACTIONS,
  gitRunCommands,
  HEAD_COMMAND,
  logCommand,
  parseBranches,
  parseLog,
  parseStatus,
  repoDirName,
  repoName,
  repoWebUrl,
  STATUS_COMMAND
} from '../../core/git/git'
import type { GitOpenTarget, GitRepo, GitRepoStatus, GitRunAction } from '../../core/git/git'
import { asItemRef, asNumber, asString } from '../../core/ipc/args'
import { execKindFor } from '../../core/page/items'
import { prepareScript } from '../../core/run/runner'
import type { Stream } from '../../core/run/runner'
import type { Item } from '../../core/page/types'
import type { Project } from '../../core/config/types'
import { expandVariables } from '../../core/config/expand'
import { resolveConfigPath, variableContext } from '../../core/config/variables'
import { handle } from '../ipc'
import { openAbsolute, openExternal } from '../open/open'
import { findItem } from '../config/project'
import { startSessionRun } from '../run/runs'
import type { SessionOf, WindowSession } from '../app/session'
import { shellPathReady } from '../infra/shellPath'
import { t } from '../../core/i18n'

// git 項目の IPC（状態・操作・ブランチ・開く・scm.open）。仕様は docs/config.md 3.11

const run = promisify(execFile)

type GitItem = Extract<Item, { kind: 'git' }>

interface Found {
  session: WindowSession
  project: Project
  item: GitItem
  launcherDir: string
  pageId: string
  path: number[]
  /** repos のそれぞれのクローン先（絶対パス） */
  dirs: string[]
}

function findGit(
  sessionOf: SessionOf,
  sender: Electron.WebContents,
  ...args: unknown[]
): Found | undefined {
  const ref = asItemRef(args[0], args[1], {})
  const session = sessionOf(sender)
  const found = ref && findItem(session?.view, ref.pageId, ref.path)
  if (!session || !ref || !found || found.item.kind !== 'git') return undefined
  const { project, launcherDir, item } = found
  // scm.root は案件で1つなので、ページ・項目の cwd によらず最上位の作業フォルダを起点にする
  const ctx = variableContext(project, launcherDir, process.env)
  const base = ctx.workDir ?? launcherDir
  const root = resolveConfigPath(
    expandVariables(project.scm?.root ?? DEFAULT_SCM_ROOT, ctx).value,
    base
  )
  const dirs = item.repos.map((repo) =>
    resolveConfigPath(expandVariables(repo.dir ?? repoDirName(repo.url), ctx).value, root)
  )
  return { session, project, item, launcherDir, pageId: ref.pageId, path: ref.path, dirs }
}

function repoAt(found: Found, index: unknown): { repo: GitRepo; dir: string } | undefined {
  const i = asNumber(index)
  if (i === undefined || !Number.isInteger(i) || !found.item.repos[i]) return undefined
  return { repo: found.item.repos[i], dir: found.dirs[i] }
}

const gitEnv = (): NodeJS.ProcessEnv => ({ ...process.env, ...GIT_ENV })

async function git(dir: string, args: string[], timeout = 15_000): Promise<string> {
  const { stdout } = await run('git', ['-C', dir, ...args], {
    env: gitEnv(),
    windowsHide: true,
    timeout,
    maxBuffer: 16 * 1024 * 1024
  })
  return stdout
}

/** 失敗したときの、git が出した理由（無ければ例外の文言） */
function reason(e: unknown): string {
  const err = e as { code?: string; stderr?: string; message?: string }
  if (err.code === 'ENOENT') return t().git.noGit
  const lines = (err.stderr ?? '').trim().split(/\r?\n/).filter(Boolean)
  return lines.at(-1) ?? err.message ?? String(e)
}

const samePath = (a: string, b: string): boolean => {
  try {
    const x = realpathSync.native(a)
    const y = realpathSync.native(b)
    return process.platform === 'win32' || process.platform === 'darwin'
      ? x.toLowerCase() === y.toLowerCase()
      : x === y
  } catch {
    return false
  }
}

async function repoStatus(dir: string, fetch: boolean): Promise<GitRepoStatus> {
  if (!existsSync(dir)) return { dir, state: 'missing' }
  let top: string
  try {
    top = (await git(dir, ['rev-parse', '--show-toplevel'])).trim()
  } catch (e) {
    const r = reason(e)
    return r === t().git.noGit ? { dir, state: 'error', error: r } : { dir, state: 'notRepo' }
  }
  // 別のリポジトリの中のフォルダ（まだクローンしていない場所）を、そのリポジトリと取り違えない
  if (!samePath(top, dir)) return { dir, state: 'notRepo' }
  let fetchError: string | undefined
  if (fetch) {
    try {
      await git(dir, FETCH_COMMAND, 60_000)
    } catch (e) {
      fetchError = reason(e)
    }
  }
  try {
    const status = parseStatus(await git(dir, STATUS_COMMAND))
    if (status.detached) status.branch = (await git(dir, HEAD_COMMAND)).trim()
    return { dir, state: 'ok', ...status, ...(fetchError ? { fetchError } : {}) }
  } catch (e) {
    return { dir, state: 'error', error: reason(e) }
  }
}

/**
 * 切り離して起動する。見つからなければ false。
 * verbatim は Windows で引数を引用符でくくらずにそのまま渡す（くくるのは呼ぶ側）
 */
function launch(
  cmd: string,
  args: string[],
  cwd: string,
  opts: { windowsHide?: boolean; verbatim?: boolean } = {}
): Promise<boolean> {
  return new Promise((resolve) => {
    const child = spawn(cmd, args, {
      cwd,
      detached: true,
      stdio: 'ignore',
      windowsHide: opts.windowsHide ?? false,
      windowsVerbatimArguments: opts.verbatim ?? false
    })
    child.on('error', () => resolve(false))
    child.on('spawn', () => {
      child.unref()
      resolve(true)
    })
  })
}

/** Mac は「ターミナル」、Windows は Windows Terminal（無ければコマンドプロンプト） */
async function openTerminal(dir: string): Promise<string | undefined> {
  if (process.platform === 'darwin') {
    try {
      await run('open', ['-a', 'Terminal', dir])
      return undefined
    } catch (e) {
      return reason(e)
    }
  }
  if (process.platform === 'win32') {
    if (await launch('wt.exe', ['-d', dir], dir)) return undefined
    // cmd.exe を直接 spawn すると標準入力が無くてすぐ終わるので、start で新しいウィンドウに開く。
    // Node に引用符を任せると、start の最初の引用符（タイトル）が崩れるので、自分でくくる。
    // タイトルが空だと、開いた cmd が「メモリ リソースが足りません」と出すので、フォルダ名にする
    // くくった中をそのまま cmd に渡すので、くくりを崩す " と、変数として展開される % を含むパスでは開かない
    if (/["%\r\n]/.test(dir)) return t().git.cmdUnsafePath
    const cmd = ['/d', '/c', 'start', `"${basename(dir)}"`, '/d', `"${dir}"`, 'cmd.exe']
    const opened = await launch('cmd.exe', cmd, dir, { windowsHide: true, verbatim: true })
    return opened ? undefined : t().open.failed('cmd.exe')
  }
  return (await launch('x-terminal-emulator', [], dir)) ? undefined : t().open.failed('terminal')
}

/** scm.open のツールが終わるのを待つ時間（ms）。過ぎても動いていれば、開けたものとして待たない */
const TOOL_WAIT = 30_000

/** scm.open が失敗したときにコンソールに出す、最後の出力の行数（cmd のエラーは2行に分かれる） */
const TOOL_ERROR_LINES = 5

/** scm.open の1つを、コンソールに出さずにリポジトリのフォルダで動かす。失敗したら理由を返す */
async function runTool(found: Found, tool: number, dir: string): Promise<string | undefined> {
  const entry = found.project.scm?.open[tool]
  const kind = entry && execKindFor(entry.scripts, process.platform)
  if (!entry || !kind) return t().run.notOnThisOs
  const req = prepareScript(
    { kind, script: entry.scripts[kind]! },
    { launcherDir: found.launcherDir, env: process.env, defaultDir: dir }
  )
  if (typeof req === 'string') return req
  const out: string[] = []
  const { handle } = await startSessionRun(found.session, req, entry.label, {
    quiet: true,
    onLines: (_: Stream, lines) => out.push(...lines)
  })
  const r = await Promise.race([
    handle.done,
    new Promise<undefined>((resolve) => setTimeout(resolve, TOOL_WAIT))
  ])
  if (!r || r.code === 0) return undefined
  const tail = out.filter((l) => l.trim()).slice(-TOOL_ERROR_LINES)
  return r.error ?? (tail.length > 0 ? tail.join('\n') : t().git.toolFailed(r.code ?? -1))
}

export function registerGitHandlers(sessionOf: SessionOf): void {
  handle('gitStatus', async (e, pageId, path, fetch) => {
    const found = findGit(sessionOf, e.sender, pageId, path)
    if (!found) return { error: t().run.itemNotFound }
    await shellPathReady()
    const repos = await Promise.all(found.dirs.map((dir) => repoStatus(dir, fetch === true)))
    return { repos }
  })

  handle('gitRun', async (e, pageId, path, index, actionArg, branchArg) => {
    const found = findGit(sessionOf, e.sender, pageId, path)
    const at = found && repoAt(found, index)
    const action = asString(actionArg) as GitRunAction | undefined
    if (!found || !at) return { error: t().git.repoNotFound }
    if (!action || !GIT_RUN_ACTIONS.includes(action)) return { error: t().run.notYet }
    const branch = asString(branchArg)
    if (action === 'checkout' && !branch) return { error: t().git.noBranch }
    await shellPathReady()
    const { repo, dir } = at
    if (action === 'clone' && existsSync(dir)) return { error: t().git.alreadyCloned(dir) }
    if (action !== 'clone' && !existsSync(dir)) return { error: t().git.notCloned(dir) }

    const { cwd, commands } = gitRunCommands(action, repo, dir, branch)
    try {
      // クローンする先の親フォルダが無ければ作る
      if (action === 'clone') await mkdir(cwd, { recursive: true })
    } catch (err) {
      return { error: (err as Error).message }
    }
    const name = repoName(repo)
    try {
      const { runId } = await startSessionRun(
        found.session,
        {
          kind: process.platform === 'win32' ? 'bat' : 'sh',
          script: commands.map(commandLine).join('\n'),
          cwd,
          env: gitEnv(),
          encoding: 'utf-8',
          platform: process.platform,
          warnings: [],
          commands
        },
        `${name}: ${t().git[action === 'checkout' ? 'switchBranch' : action]}`,
        { at: { pageId: found.pageId, path: found.path } }
      )
      return { runId }
    } catch (err) {
      return { error: (err as Error).message }
    }
  })

  handle('gitBranches', async (e, pageId, path, index) => {
    const found = findGit(sessionOf, e.sender, pageId, path)
    const at = found && repoAt(found, index)
    if (!at) return { error: t().git.repoNotFound }
    await shellPathReady()
    try {
      return { branches: parseBranches(await git(at.dir, BRANCHES_COMMAND)) }
    } catch (err) {
      return { error: reason(err) }
    }
  })

  handle('gitLog', async (e, pageId, path, index, all) => {
    const found = findGit(sessionOf, e.sender, pageId, path)
    const at = found && repoAt(found, index)
    if (!at) return { error: t().git.repoNotFound }
    await shellPathReady()
    try {
      return { commits: parseLog(await git(at.dir, logCommand(all === true))) }
    } catch (err) {
      return { error: reason(err) }
    }
  })

  handle('gitOpen', async (e, pageId, path, index, targetArg) => {
    const found = findGit(sessionOf, e.sender, pageId, path)
    const at = found && repoAt(found, index)
    const target = asString(targetArg) as GitOpenTarget | undefined
    if (!at) return { error: t().git.repoNotFound }
    if (!target || !GIT_OPEN_TARGETS.includes(target)) return { error: t().run.notYet }
    if (target === 'web') {
      const web = repoWebUrl(at.repo.url)
      return web ? openExternal(web) : { error: t().git.noWebPage }
    }
    if (!existsSync(at.dir)) return { error: t().open.notFound(at.dir) }
    if (target === 'folder') return openAbsolute(at.dir)
    const error = await openTerminal(at.dir)
    return error ? { error: t().open.failed(error) } : {}
  })

  handle('gitTool', async (e, pageId, path, index, toolArg) => {
    const found = findGit(sessionOf, e.sender, pageId, path)
    const at = found && repoAt(found, index)
    const tool = asNumber(toolArg)
    if (!found || !at) return { error: t().git.repoNotFound }
    if (tool === undefined) return { error: t().run.notYet }
    if (!existsSync(at.dir)) return { error: t().open.notFound(at.dir) }
    await shellPathReady()
    try {
      const error = await runTool(found, tool, at.dir)
      return error ? { error: `${found.project.scm?.open[tool]?.label}: ${error}` } : {}
    } catch (err) {
      return { error: (err as Error).message }
    }
  })
}
