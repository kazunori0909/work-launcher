import { useCallback, useContext, useEffect, useRef, useState } from 'react'
import {
  LOCAL_STATUS_INTERVAL,
  LOG_COUNT,
  repoHostName,
  repoName,
  repoWebUrl
} from '../../../../core/git/git'
import type {
  GitCommit,
  GitOpenTarget,
  GitRepoStatus,
  GitRunAction
} from '../../../../core/git/git'
import { isDisabled } from '../../../../core/page/itemState'
import type { Item } from '../../../../core/page/types'
import { DisabledContext } from '../page/disabledContext'
import { askConfirm } from '../../shared/confirm'
import { GitLogDialog } from './GitLogDialog'
import type { GitTool } from '../page/pageContext'
import { Icon } from '../../shared/ui/Icon'
import { SelectContext } from '../page/selectContext'
import { t } from '../../../../core/i18n'

type GitItem = Extract<Item, { kind: 'git' }>

interface Props {
  item: GitItem
  pageId: string
  path: number[]
  /** サーバーの状態を取りに行く間隔（秒。0 なら取りに行かない） */
  fetch: number
  tools: GitTool[]
  onError(message: string): void
}

/** 実行中の操作（行の位置 → runId） */
type Busy = Record<number, number>

/**
 * git 項目の表。表示している間は手元の状態を一定間隔で取り直し、fetch が 0 でなければ
 * その間隔でサーバーの状態も取りに行く。操作が終わったとき・ウィンドウに戻ったときも取り直す
 */
export function GitTable({ item, pageId, path, fetch, tools, onError }: Props): React.JSX.Element {
  const disabled = isDisabled(useContext(DisabledContext), useContext(SelectContext).values, item)
  const [repos, setRepos] = useState<GitRepoStatus[]>()
  const [busy, setBusyState] = useState<Busy>({})
  const busyRef = useRef<Busy>({})
  const setBusy = (next: Busy): void => {
    busyRef.current = next
    setBusyState(next)
  }
  /** 開いている一覧（ブランチ、または隠している操作）。行の位置と出す位置 */
  const [menu, setMenu] = useState<{
    kind: 'branch' | 'more'
    index: number
    branches?: string[]
    left: number
    top: number
  }>()
  /** 開いている履歴 */
  const [log, setLog] = useState<{ title: string; commits: GitCommit[] }>()
  const key = `${pageId}/${path.join('.')}`
  const keyRef = useRef(key)
  keyRef.current = key

  const refresh = useCallback(
    async (fetch: boolean) => {
      const r = await window.launcher.gitStatus(pageId, path, fetch)
      // 取っている間にページが変わったら捨てる
      if (keyRef.current !== `${pageId}/${path.join('.')}`) return
      if ('error' in r) onError(r.error)
      else setRepos(r.repos)
    },
    // path は描くたびに新しい並びになるので、key で見る
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [key, onError]
  )

  useEffect(() => {
    setRepos(undefined)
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

  const name = (index: number): string => {
    const repo = item.repos[index]
    return repoName(repo)
  }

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

  const showLog = async (index: number): Promise<void> => {
    const r = await window.launcher.gitLog(pageId, path, index)
    if ('error' in r) onError(`${name(index)}: ${r.error}`)
    else setLog({ title: t().git.logTitle(name(index)), commits: r.commits })
  }

  const isOpen = (kind: 'branch' | 'more', index: number): boolean =>
    menu?.kind === kind && menu.index === index

  // 表は横に流れる枠の中にあるので、一覧は画面に固定して重ねる（枠で切れない・表の幅を変えない）
  const below = (anchor: HTMLElement): { left: number; top: number } => {
    const rect = anchor.getBoundingClientRect()
    return { left: rect.left, top: rect.bottom + 4 }
  }

  const showBranches = async (index: number, anchor: HTMLElement): Promise<void> => {
    if (isOpen('branch', index)) return setMenu(undefined)
    const r = await window.launcher.gitBranches(pageId, path, index)
    if ('error' in r) return onError(`${name(index)}: ${r.error}`)
    setMenu({ kind: 'branch', index, branches: r.branches, ...below(anchor) })
  }

  const showMore = (index: number, anchor: HTMLElement): void => {
    setMenu(isOpen('more', index) ? undefined : { kind: 'more', index, ...below(anchor) })
  }

  /** 開いている一覧の中身。状態が変わっても合うよう、描くたびに作る */
  const menuItems = (): MenuEntry[] => {
    if (!menu) return []
    const i = menu.index
    const s = repos?.[i]
    if (menu.kind === 'branch') {
      if (s?.state !== 'ok') return []
      const list = menu.branches ?? []
      const all = s.branch && !list.includes(s.branch) ? [s.branch, ...list] : list
      return all.map((b) => ({
        label: b,
        checked: b === s.branch,
        onPick: () => {
          if (b !== s.branch) void runAction(i, 'checkout', b)
        }
      }))
    }
    const running = busy[i] !== undefined
    const web = repoWebUrl(item.repos[i].url)
    const entries: MenuEntry[] = []
    if (s?.state === 'ok') {
      const off = running || !s.upstream
      entries.push(
        {
          label: t().git.resetTip,
          icon: 'undo-2',
          disabled: off,
          onPick: () => void runAction(i, 'reset')
        },
        {
          label: t().git.resetCleanTip,
          icon: 'eraser',
          disabled: off,
          onPick: () => void runAction(i, 'resetClean')
        },
        'sep',
        {
          label: t().git.logTip(LOG_COUNT),
          icon: 'git-commit-vertical',
          onPick: () => void showLog(i)
        }
      )
    }
    // ページを作れない URL（ローカルのパスなど）では出さない
    if (web) {
      entries.push({
        label: t().git.web(repoHostName(web)),
        icon: 'globe',
        onPick: () => void open(i, 'web')
      })
    }
    if (s && s.state !== 'missing') {
      for (const tool of tools) {
        entries.push({
          label: tool.label,
          icon: tool.icon ?? 'app-window',
          onPick: () => void runTool(i, tool.index)
        })
      }
    }
    return entries
  }

  const button = (
    label: string,
    icon: string,
    onClick: () => void,
    opts: { off?: boolean; tooltip?: string; iconOnly?: boolean } = {}
  ): React.JSX.Element => (
    <button
      className={opts.iconOnly ? 'item git-action icon-only' : 'item git-action'}
      disabled={disabled || opts.off}
      data-tooltip={opts.tooltip ?? (opts.iconOnly ? label : undefined)}
      aria-label={opts.iconOnly ? label : undefined}
      onClick={onClick}
    >
      <Icon name={icon} size={14} />
      {!opts.iconOnly && label}
    </button>
  )

  return (
    <div className="item-git">
      <div className="git-title">
        <Icon name={item.icon ?? 'folder-git-2'} />
        {item.title !== undefined && <span>{item.title}</span>}
        <button
          className="git-refresh"
          data-tooltip={t().git.refresh}
          aria-label={t().git.refresh}
          disabled={disabled}
          onClick={() => void refresh(true)}
        >
          <Icon name="refresh-cw" size={14} />
        </button>
      </div>
      <div className="git-scroll">
        <table className="git-table">
          <thead>
            <tr>
              <th>{t().git.dir}</th>
              <th>{t().git.branch}</th>
              <th>{t().git.state}</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {item.repos.map((repo, i) => {
              const s = repos?.[i]
              const running = busy[i] !== undefined
              // クローン前に「…」に入るのはページを開くだけなので、ページを作れなければ出さない
              const more = (s !== undefined && s.state !== 'missing') || !!repoWebUrl(repo.url)
              return (
                <tr key={i}>
                  <td className="git-name" data-tooltip={s?.dir}>
                    {name(i)}
                  </td>
                  <td className="git-branch">
                    {s?.state !== 'ok' ? (
                      '—'
                    ) : (
                      <button
                        className="git-branch-button"
                        data-tooltip={t().git.switchBranch}
                        disabled={disabled || running}
                        aria-haspopup="menu"
                        aria-expanded={isOpen('branch', i)}
                        onClick={(e) => void showBranches(i, e.currentTarget)}
                      >
                        <Icon name="git-branch" size={14} />
                        <span className="git-branch-name">{s.branch}</span>
                        <Icon name="chevron-down" size={14} />
                      </button>
                    )}
                  </td>
                  <td className="git-state">
                    <StateText status={s} />
                  </td>
                  <td>
                    <div className="git-actions">
                      {s?.state === 'missing' &&
                        button(t().git.clone, 'download', () => void runAction(i, 'clone'), {
                          off: running
                        })}
                      {s?.state === 'ok' &&
                        button(
                          t().git.pull,
                          'arrow-down-to-line',
                          () => void runAction(i, 'pull'),
                          {
                            off: running || !s.upstream,
                            tooltip: t().git.pullTip,
                            iconOnly: true
                          }
                        )}
                      {s !== undefined && s.state !== 'missing' && (
                        <>
                          {button(t().git.folder, 'folder-open', () => void open(i, 'folder'), {
                            iconOnly: true
                          })}
                          {button(
                            t().git.terminal,
                            'square-terminal',
                            () => void open(i, 'terminal'),
                            { iconOnly: true }
                          )}
                        </>
                      )}
                      {more && (
                        <button
                          className="item git-action icon-only"
                          data-tooltip={t().git.more}
                          aria-label={t().git.more}
                          aria-haspopup="menu"
                          aria-expanded={isOpen('more', i)}
                          disabled={disabled}
                          onClick={(e) => showMore(i, e.currentTarget)}
                        >
                          <Icon name="ellipsis" size={14} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      {menu && (
        <PopupMenu
          left={menu.left}
          top={menu.top}
          branch={menu.kind === 'branch'}
          items={menuItems()}
          onClose={() => setMenu(undefined)}
        />
      )}
      {log && <GitLogDialog {...log} onClose={() => setLog(undefined)} />}
    </div>
  )
}

/** 一覧の1行（'sep' は区切りの線） */
type MenuEntry =
  { label: string; icon?: string; checked?: boolean; disabled?: boolean; onPick(): void } | 'sep'

/**
 * ボタンの下に重ねる一覧（ブランチ・隠している操作）。外を押す・Esc・スクロール・選ぶで閉じる。
 * branch のときは選んでいる印の欄を付け、等幅で出す
 */
function PopupMenu(props: {
  left: number
  top: number
  branch: boolean
  items: MenuEntry[]
  onClose(): void
}): React.JSX.Element {
  const { left, top, branch, items, onClose } = props
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const onDown = (e: PointerEvent): void => {
      if (!ref.current?.contains(e.target as Node)) onClose()
    }
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') onClose()
    }
    const onMove = (e: Event): void => {
      if (!ref.current?.contains(e.target as Node)) onClose()
    }
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('keydown', onKey)
    window.addEventListener('scroll', onMove, true)
    window.addEventListener('resize', onClose)
    return () => {
      document.removeEventListener('pointerdown', onDown)
      document.removeEventListener('keydown', onKey)
      window.removeEventListener('scroll', onMove, true)
      window.removeEventListener('resize', onClose)
    }
  }, [onClose])
  return (
    <div
      className={branch ? 'git-menu git-menu-branch' : 'git-menu'}
      role="menu"
      ref={ref}
      style={{ left, top }}
    >
      {items.map((m, n) =>
        m === 'sep' ? (
          <hr key={n} />
        ) : (
          <button
            key={n}
            role={branch ? 'menuitemradio' : 'menuitem'}
            aria-checked={branch ? m.checked : undefined}
            disabled={m.disabled}
            onClick={() => {
              onClose()
              m.onPick()
            }}
          >
            {branch && (
              <span className="git-menu-check">{m.checked && <Icon name="check" size={14} />}</span>
            )}
            {m.icon && <Icon name={m.icon} size={14} />}
            {m.label}
          </button>
        )
      )}
    </div>
  )
}

function StateText({ status: s }: { status?: GitRepoStatus }): React.JSX.Element {
  if (!s) return <span className="git-muted">{t().git.checking}</span>
  if (s.state === 'missing') return <span className="git-muted">{t().git.missing}</span>
  if (s.state === 'notRepo') return <span className="git-warn">{t().git.notRepo}</span>
  if (s.state === 'error') return <span className="git-warn">{s.error}</span>
  const parts: React.JSX.Element[] = []
  if (s.changes)
    parts.push(
      <span key="c" className="git-warn">
        {t().git.changes(s.changes)}
      </span>
    )
  if (s.behind)
    parts.push(
      <span key="b" className="git-accent">
        {t().git.behind(s.behind)}
      </span>
    )
  if (s.ahead)
    parts.push(
      <span key="a" className="git-accent">
        {t().git.ahead(s.ahead)}
      </span>
    )
  if (!s.upstream)
    parts.push(
      <span key="u" className="git-muted">
        {t().git.noUpstream}
      </span>
    )
  if (parts.length === 0)
    parts.push(
      <span key="ok" className="git-ok">
        {t().git.clean}
      </span>
    )
  return (
    <span
      className="git-state-parts"
      data-tooltip={s.fetchError && t().git.fetchFailed(s.fetchError)}
    >
      {parts}
      {s.fetchError && <Icon name="cloud-off" size={14} />}
    </span>
  )
}
