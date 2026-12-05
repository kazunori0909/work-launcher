import { useEffect } from 'react'
import { t } from '../../../../core/i18n'

/** 文ごとに包み、入りきらない文を次の行から始める（→ docs/writing.md「画面での改行」）。改行はそのまま残す */
function bySentence(message: string): React.ReactNode {
  return message.split('\n').map((line, i) => (
    <span key={i} className="confirm-line">
      {line.split(/(?<=[。？！])/).map((s, j) => (
        <span key={j} className="confirm-sentence">
          {s}
        </span>
      ))}
    </span>
  ))
}

/**
 * OK・キャンセルの確認。はじめはキャンセルにフォーカスを当て、Enter を押し違えても動かさない。
 * Esc・外側のクリックもキャンセルにする。note は本文の下に添える補足（Web サイトの体験ページの注意書き）
 */
export function ConfirmDialog({
  message,
  note,
  onClose
}: {
  message: string
  note?: string
  onClose(ok: boolean): void
}): React.JSX.Element {
  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') onClose(false)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])
  const [ok, cancel] = t().confirmButtons
  return (
    <div className="confirm-backdrop" onClick={() => onClose(false)}>
      <div
        className="confirm"
        role="alertdialog"
        aria-modal="true"
        aria-describedby="confirm-message"
        onClick={(e) => e.stopPropagation()}
      >
        <p id="confirm-message">{bySentence(message)}</p>
        {note && <p className="confirm-note">{bySentence(note)}</p>}
        <div className="confirm-buttons">
          <button type="button" className="item" autoFocus onClick={() => onClose(false)}>
            {cancel}
          </button>
          <button type="button" className="item" onClick={() => onClose(true)}>
            {ok}
          </button>
        </div>
      </div>
    </div>
  )
}
