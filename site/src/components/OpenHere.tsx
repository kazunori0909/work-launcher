import { Icon } from '../../../src/renderer/src/shared/ui/Icon'

/** 説明の中の「このブラウザで開いてみる」（別のタブで開く） */
export function OpenHere({ href, label }: { href: string; label: string }): React.JSX.Element {
  return (
    <a className="s-try-open" href={href} target="_blank" rel="noopener noreferrer">
      <Icon name="external-link" size={14} />
      {label}
    </a>
  )
}
