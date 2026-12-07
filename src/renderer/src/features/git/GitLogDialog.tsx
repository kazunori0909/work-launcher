import { useEffect, useMemo } from 'react'
import { createPortal } from 'react-dom'
import type { GitCommit } from '../../../../core/git/git'
import { layoutGraph } from '../../../../core/git/graph'
import type { GraphRow } from '../../../../core/git/graph'
import { Icon } from '../../shared/ui/Icon'
import { overlayHost } from '../../shared/overlay'
import { t } from '../../../../core/i18n'

/** 1行の高さとレーンの幅（px）。図は行ごとの SVG を縦につなげて描く */
const ROW = 32
const LANE = 16

/** レーンの色（ライト・ダークのどちらでも読める濃さ） */
const COLORS = ['#3b82f6', '#a855f7', '#22a06b', '#e5832a', '#e5487d', '#14a3b8', '#8b7a2b']
const color = (lane: number): string => COLORS[lane % COLORS.length]

/** git 項目の履歴を重ねて出す。Esc・外側のクリック・閉じるボタンで閉じる */
export function GitLogDialog({
  title,
  commits,
  all,
  onAllChange,
  onClose
}: {
  title: string
  commits: GitCommit[]
  /** ほかのブランチのコミットも出しているか */
  all: boolean
  onAllChange(all: boolean): void
  onClose(): void
}): React.JSX.Element {
  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])
  const graph = useMemo(() => layoutGraph(commits), [commits])
  const graphWidth = Math.max(graph.width, 1) * LANE
  return createPortal(
    <div className="git-log-backdrop" onClick={onClose}>
      <div
        className="git-log"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="git-log-head">
          <span>{title}</span>
          <label className="git-log-all" data-tooltip={t().git.logAllTip}>
            <input
              type="checkbox"
              checked={all}
              onChange={(e) => onAllChange(e.currentTarget.checked)}
            />
            {t().git.logAll}
          </label>
          <button
            type="button"
            className="git-log-close"
            aria-label={t().git.logClose}
            data-tooltip={t().git.logClose}
            onClick={onClose}
            autoFocus
          >
            <Icon name="x" size={16} />
          </button>
        </div>
        <div className="git-log-body">
          <table>
            <tbody>
              {commits.map((c, i) => (
                <tr key={c.hash} style={{ height: ROW }}>
                  <td className="git-log-graph" aria-hidden="true">
                    <GraphCell
                      row={graph.rows[i]}
                      width={graphWidth}
                      head={c.refs.some((r) => r.kind === 'head')}
                    />
                  </td>
                  <td className="git-log-subject" title={c.subject}>
                    {c.refs.map((r) => (
                      <span
                        key={r.name}
                        className={`git-log-ref git-log-ref-${r.kind}`}
                        style={r.kind === 'head' ? { borderColor: color(graph.rows[i].lane) } : {}}
                      >
                        {r.name}
                      </span>
                    ))}
                    {c.subject}
                  </td>
                  <td className="git-log-author">{c.author}</td>
                  <td className="git-log-date">{c.date}</td>
                  <td className="git-log-hash">{c.hash.slice(0, 7)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>,
    overlayHost()
  )
}

/** 1行分の点と線。上下の行と端でつながる */
function GraphCell({
  row,
  width,
  head
}: {
  row: GraphRow
  width: number
  head: boolean
}): React.JSX.Element {
  const x = (lane: number): number => lane * LANE + LANE / 2
  const y = (v: number): number => v * ROW
  const cx = x(row.lane)
  return (
    <svg width={width} height={ROW} className="git-log-svg">
      {row.lines.map((l, i) => {
        const [x1, y1, x2, y2] = [x(l.x1), y(l.y1), x(l.x2), y(l.y2)]
        const my = (y1 + y2) / 2
        const d =
          x1 === x2 ? `M${x1} ${y1}V${y2}` : `M${x1} ${y1}C${x1} ${my} ${x2} ${my} ${x2} ${y2}`
        return <path key={i} d={d} stroke={color(l.lane)} />
      })}
      {head ? (
        <circle cx={cx} cy={ROW / 2} r={5} className="git-log-dot-head" stroke={color(row.lane)} />
      ) : (
        <circle cx={cx} cy={ROW / 2} r={4} fill={color(row.lane)} />
      )}
    </svg>
  )
}
