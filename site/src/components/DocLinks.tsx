import { useContext } from 'react'
import { Icon } from '../../../src/renderer/src/shared/ui/Icon'
import { href } from '../i18n'
import { docPath, DocLinkContext } from '../try/docLinks'
import type { DocKey } from '../try/docLinks'

/**
 * 吹き出しのフッターの、説明の章・見出しへのリンク（1行に1つ）。
 * 別のタブで開く（体験ページのチャットや OS の選択を残すため）
 */
export function DocLinks({ to }: { to: DocKey[] }): React.JSX.Element | null {
  const docs = useContext(DocLinkContext)
  if (!docs || to.length === 0) return null
  return (
    <footer className="s-try-docs">
      {to.map((key) => (
        <a key={key} href={href(docs.lang, docPath(key))} target="_blank" rel="noopener noreferrer">
          <Icon name="book-open" size={14} />
          {docs.titles[key]}
        </a>
      ))}
    </footer>
  )
}
