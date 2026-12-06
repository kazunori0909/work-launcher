import { useEffect, useRef } from 'react'
import { Icon } from '../../shared/ui/Icon'

/** 一覧の1行（'sep' は区切りの線） */
export type MenuEntry =
  { label: string; icon?: string; checked?: boolean; disabled?: boolean; onPick(): void } | 'sep'

/**
 * ボタンの下に重ねる一覧（ブランチ・隠している操作）。外を押す・Esc・スクロール・選ぶで閉じる。
 * branch のときは選んでいる印の欄を付け、等幅で出す
 */
export function PopupMenu(props: {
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
