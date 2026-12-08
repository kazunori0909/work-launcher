// 体験ページのリンクの文字を、ビルド時にヘルプの章を描いて作る（try.astro から呼ぶ。ブラウザには送らない）

import { renderToStaticMarkup } from 'react-dom/server'
import type { Lang } from '../../../src/core/i18n'
import { HELP_BOOKS } from '../../../src/renderer/src/help/sections'
import type { HelpSection } from '../../../src/renderer/src/help/sections/book'
import { WebHelp } from '../components/WebHelp'
import { DOC_LINKS } from './docLinks'
import type { DocKey, DocTitles } from './docLinks'

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'" }

/** HTML の文字だけ。タグは消えるまで繰り返し消し、エンティティはそのあとで戻す */
function textOf(html: string): string {
  let text = html
  for (let prev = ''; prev !== text; ) {
    prev = text
    text = text.replace(/<[^>]*>/g, '')
  }
  return text.replace(/&(amp|lt|gt|quot|#39);/g, (_, e: string) => ENTITIES[e]).trim()
}

/** 章の h3 の id → 見出しの文字（Web の `#` のリンクは除く） */
function headings(lang: Lang, chapter: string, Body: HelpSection['Body']): Map<string, string> {
  const html = renderToStaticMarkup(
    <WebHelp lang={lang}>
      <Body platform="win32" onError={() => {}} />
    </WebHelp>
  )
  const found = new Map<string, string>()
  for (const m of html.matchAll(/<h3 id="([^"]+)">(.*?)<\/h3>/g)) {
    found.set(m[1], textOf(m[2].replace(/<a class="help-anchor"[^>]*>.*?<\/a>/g, '')))
  }
  if (found.size === 0) throw new Error(`docs/${chapter}/ に見出しがありません`)
  return found
}

/** 飛ぶ先ごとの「章 › 見出し」。章や見出しが無ければビルドを止める */
export function docTitles(lang: Lang): DocTitles {
  const sections = HELP_BOOKS[lang].flatMap((g) => g.sections)
  const cache = new Map<string, Map<string, string>>()
  const entries = (Object.keys(DOC_LINKS) as DocKey[]).map((key) => {
    const [chapter, id] = DOC_LINKS[key].split('#')
    const section = sections.find((s) => s.id === chapter)
    if (!section) throw new Error(`体験ページのリンク先の章がありません: ${chapter}`)
    if (!id) return [key, section.title]
    if (!cache.has(chapter)) cache.set(chapter, headings(lang, chapter, section.Body))
    const heading = cache.get(chapter)?.get(id)
    if (!heading) throw new Error(`体験ページのリンク先の見出しがありません: ${DOC_LINKS[key]}`)
    return [key, `${section.title} › ${heading}`]
  })
  return Object.fromEntries(entries) as DocTitles
}
