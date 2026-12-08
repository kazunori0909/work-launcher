import { useCallback, useEffect, useRef, useState } from 'react'
import { LOCAL_STATUS_INTERVAL, repoName } from '../../../../core/git/git'
import type {
  GitCommit,
  GitOpenTarget,
  GitRepoStatus,
  GitRunAction
} from '../../../../core/git/git'
import type { Item } from '../../../../core/page/types'
import { askConfirm } from '../../shared/confirm'
import { t } from '../../../../core/i18n'

type GitItem = Extract<Item, { kind: 'git' }>

/** 実行中の操作（行の位置 → runId） */
export type Busy = Record<number, number>

interface Options {
  item: GitItem
  pageId: string
  path: number[]
  /** サーバーの状態を取りに行く間隔（秒。0 なら取りに行かない） */
  fetch: number
  onError(message: string): void
}

export interface GitRepos {
  /** 取り終えるまでは undefined */
  repos?: GitRepoStatus[]
  busy: Busy
  refresh(fetch: boolean): Promise<void>
  /** 確認が要る操作（reset など）は確かめてから実行する */
  runAction(index: number, action: GitRunAction, branch?: string): Promise<void>
  open(index: number, target: GitOpenTarget): Promise<void>
  runTool(index: number, tool: number): Promise<void>
  /** 失敗したときは onError に出して undefined */
  loadLog(index: number, all: boolean): Promise<{ title: string; commits: GitCommit[] } | undefined>
  loadBranches(index: number): Promise<string[] | undefined>
}

/**
 * git 項目のリポジトリの状態と操作。表示している間は手元の状態を一定間隔で取り直し、fetch が 0 でなければ
 * その間隔でサーバーの状態も取りに行く。操作が終わったとき・ウィンドウに戻ったときも取り直す
 */
export function useGitRepos({ item, pageId, path, fetch, onError }: Options): GitRepos {
  // どのページの一覧かを持たせ、ページが変わったら取り終えるまで undefined にする
  const [loaded, setLoaded] = useState<{ key: string; repos: GitRepoStatus[] }>()
  const [busy, setBusyState] = useState<Busy>({})
  const busyRef = useRef<Busy>({})
  const setBusy = (next: Busy): void => {
    busyRef.current = next
    setBusyState(next)
  }
  const key = `${pageId}/${path.join('.')}`
  const repos = loaded?.key === key ? loaded.repos : undefined
  const keyRef = useRef(key)
  useEffect(() => {
    keyRef.current = key
  }, [key])

  const refresh = useCallback(
    (fetch: boolean) =>
      window.launcher.gitStatus(pageId, path, fetch).then((r) => {
        // 取っている間にページが変わったら捨てる
        if (keyRef.current !== key) return
        if ('error' in r) onError(r.error)
        else setLoaded({ key, repos: r.repos })
      }),
    // path は描くたびに新しい並びになるので、key で見る
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [key, onError]
  )

  useEffect(() => {
    void refresh(fetch > 0)
    const local = setInterval(() => {
      if (document.visibilityState === 'visible') void refresh(false)
    }, LOCAL_STATUS_INTERVAL)
    const remote =
      fetch > 0
        ? setInterval(() => {
            if (document.visibilityState === 'visible') void refresh(true)
          }, fetch * 1000)
        : undefined
    const onFocus = (): void => void refresh(false)
    window.addEventListener('focus', onFocus)
    return () => {
      clearInterval(local)
      if (remote) clearInterval(remote)
      window.removeEventListener('focus', onFocus)
    }
  }, [refresh, fetch])

  // 操作の実行が終わったら、その行を使えるようにして状態を取り直す
  useEffect(
    () =>
      window.launcher.onRunEvent((event) => {
        if (event.type !== 'exit') return
        const cur = busyRef.current
        const index = Object.entries(cur).find(([, id]) => id === event.runId)?.[0]
        if (index === undefined) return
        const next = { ...cur }
        delete next[Number(index)]
        setBusy(next)
        void refresh(false)
      }),
    [refresh]
  )

  const name = (index: number): string => repoName(item.repos[index])

  const runAction = async (index: number, action: GitRunAction, branch?: string): Promise<void> => {
    const message =
      action === 'reset'
        ? t().git.confirmReset(name(index))
        : action === 'resetClean'
          ? t().git.confirmResetClean(name(index))
          : undefined
    if (message !== undefined && !(await askConfirm(message))) return
    const r = await window.launcher.gitRun(pageId, path, index, action, branch)
    if ('error' in r) onError(`${name(index)}: ${r.error}`)
    else setBusy({ ...busyRef.current, [index]: r.runId })
  }

  const open = async (index: number, target: GitOpenTarget): Promise<void> => {
    const r = await window.launcher.gitOpen(pageId, path, index, target)
    if (r.error) onError(`${name(index)}: ${r.error}`)
  }

  const runTool = async (index: number, tool: number): Promise<void> => {
    const r = await window.launcher.gitTool(pageId, path, index, tool)
    if (r.error) onError(`${name(index)}: ${r.error}`)
  }

  const loadLog = async (
    index: number,
    all: boolean
  ): Promise<{ title: string; commits: GitCommit[] } | undefined> => {
    const r = await window.launcher.gitLog(pageId, path, index, all)
    if ('error' in r) {
      onError(`${name(index)}: ${r.error}`)
      return undefined
    }
    return { title: t().git.logTitle(name(index)), commits: r.commits }
  }

  const loadBranches = async (index: number): Promise<string[] | undefined> => {
    const r = await window.launcher.gitBranches(pageId, path, index)
    if ('error' in r) {
      onError(`${name(index)}: ${r.error}`)
      return undefined
    }
    return r.branches
  }

  return { repos, busy, refresh, runAction, open, runTool, loadLog, loadBranches }
}
