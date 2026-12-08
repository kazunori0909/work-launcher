import { useContext, useState } from 'react'
import { LOG_COUNT, repoHostName, repoName, repoWebUrl } from '../../../../core/git/git'
import type { GitCommit, GitRepoStatus } from '../../../../core/git/git'
import { isDisabled } from '../../../../core/page/itemState'
import type { Item } from '../../../../core/page/types'
import { DisabledContext } from '../page/disabledContext'
import { GitLogDialog } from './GitLogDialog'
import type { GitTool } from '../page/pageContext'
import { Icon } from '../../shared/ui/Icon'
import { SelectContext } from '../page/selectContext'
import { t } from '../../../../core/i18n'
import { PopupMenu } from './PopupMenu'
import type { MenuEntry } from './PopupMenu'
import { useGitRepos } from './useGitRepos'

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

/** git 項目の表。状態の取得と操作は useGitRepos にある */
export function GitTable({ item, pageId, path, fetch, tools, onError }: Props): React.JSX.Element {
  const disabled = isDisabled(useContext(DisabledContext), useContext(SelectContext).values, item)
  const { repos, busy, refresh, runAction, open, runTool, loadLog, loadBranches } = useGitRepos({
    item,
    pageId,
    path,
    fetch,
    onError
  })
  /** 開いている一覧（ブランチ、または隠している操作）。行の位置と、押したボタンと出す位置 */
  const [menu, setMenu] = useState<{
    kind: 'branch' | 'more'
    index: number
    branches?: string[]
    anchor: HTMLElement
    left: number
    top: number
  }>()
  /** 開いている履歴 */
  const [log, setLog] = useState<{
    index: number
    all: boolean
    title: string
    commits: GitCommit[]
  }>()

  const name = (index: number): string => repoName(item.repos[index])

  const showLog = async (index: number, all = false): Promise<void> => {
    const r = await loadLog(index, all)
    if (r) setLog({ index, all, ...r })
  }

  const isOpen = (kind: 'branch' | 'more', index: number): boolean =>
    menu?.kind === kind && menu.index === index

  // 表は横に流れる枠の中にあるので、一覧は画面に固定して重ねる（枠で切れない・表の幅を変えない）
  const below = (anchor: HTMLElement): { anchor: HTMLElement; left: number; top: number } => {
    const rect = anchor.getBoundingClientRect()
    return { anchor, left: rect.left, top: rect.bottom + 4 }
  }

  const showBranches = async (index: number, anchor: HTMLElement): Promise<void> => {
    if (isOpen('branch', index)) return setMenu(undefined)
    const branches = await loadBranches(index)
    if (branches) setMenu({ kind: 'branch', index, branches, ...below(anchor) })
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
          anchor={menu.anchor}
          left={menu.left}
          top={menu.top}
          branch={menu.kind === 'branch'}
          items={menuItems()}
          onClose={() => setMenu(undefined)}
        />
      )}
      {log && (
        <GitLogDialog
          title={log.title}
          commits={log.commits}
          all={log.all}
          onAllChange={(all) => void showLog(log.index, all)}
          onClose={() => setLog(undefined)}
        />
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
