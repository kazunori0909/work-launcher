import { useState } from 'react'
import type { ReactNode } from 'react'
import { Icon } from '../components/Icon'
import { Section } from './parts'
import type { SectionProps } from './parts'
import { getLang } from '../../../core/i18n'
import { HELP_BOOKS } from './sections'

// 組み込みのヘルプ。仕様の正は docs/config.md。ここは利用者向けに要点と見本を載せる。
// 章の本文は sections/<言語>/ に1章1ファイルで置く

/** 設定に書いた help ページの項目を出す章 */
const PROJECT_ID = 'project'

interface Props extends SectionProps {
  /** 表示中の章の ID。無ければ最初の章 */
  selected?: string
  onSelect(id: string): void
  /** 設定に help ページがあれば、その項目（最初の章として出す） */
  projectHelp?: ReactNode
  /** 最初の章の名前（案件名。ヘッダーと同じ） */
  projectTitle: string
}

/**
 * 左に分類ごとの章の一覧（二階層）、右に選んだ章の本文。
 * 分類は1つだけ開く（既定は表示中の章の分類）。窓が低くても一覧がはみ出さないようにするため
 */
export function HelpPage({
  selected,
  onSelect,
  projectHelp,
  projectTitle,
  ...props
}: Props): React.JSX.Element {
  const book = HELP_BOOKS[getLang()]
  const projectSection = { id: PROJECT_ID, title: projectTitle }
  const groups: readonly { label?: string; sections: readonly { id: string; title: string }[] }[] =
    projectHelp ? [{ sections: [projectSection] }, ...book] : book
  const sections = book.flatMap((g) => g.sections)
  const all = groups.flatMap((g) => g.sections)
  const active = all.find((s) => s.id === selected) ?? all[0]
  const body = sections.find((s) => s.id === active.id)
  // 分類名を押して開いた分類（'' はすべて閉じた）。章を選ぶと、表示中の章の分類に戻る
  const [opened, setOpened] = useState<string>()
  // 案件のヘルプ（分類なし）を出しているときは、最初の分類を開いておく
  const activeLabel = groups.find((g) => g.sections.includes(active))?.label ?? book[0]?.label
  const shown = opened ?? activeLabel

  return (
    <div className="sidenav">
      <nav className="sidenav-list">
        {groups.map((g) => {
          const open = !g.label || g.label === shown
          return (
            <div
              key={g.label ?? PROJECT_ID}
              className={open ? 'sidenav-group open' : 'sidenav-group'}
            >
              {g.label && (
                <button
                  type="button"
                  className="sidenav-group-label"
                  aria-expanded={open}
                  onClick={() => setOpened(open ? '' : g.label)}
                >
                  <Icon name="chevron-right" size={14} />
                  <span>{g.label}</span>
                </button>
              )}
              {/* 閉じた分類も描いておき、高さを動かして開閉する。閉じている間は Tab で移らない */}
              <div className="sidenav-sections" inert={!open}>
                <div>
                  {g.sections.map(({ id, title }) => (
                    <button
                      key={id}
                      type="button"
                      className={id === active.id ? 'active' : undefined}
                      onClick={() => {
                        onSelect(id)
                        setOpened(undefined)
                        document.querySelector('.page')?.scrollTo(0, 0)
                      }}
                    >
                      {title}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )
        })}
      </nav>
      <article className="sidenav-body help">
        <Section id={active.id} title={active.title}>
          {body ? <body.Body {...props} /> : projectHelp}
        </Section>
      </article>
    </div>
  )
}
