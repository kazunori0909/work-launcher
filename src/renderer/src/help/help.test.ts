import { describe, expect, it } from 'vitest'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { LANGS } from '../../../core/i18n'
import { HELP_EN } from './sections/en'
import { HELP_JA } from './sections/ja'
import type { HelpGroup } from './sections/book'

const BOOKS: Record<(typeof LANGS)[number], readonly HelpGroup[]> = { ja: HELP_JA, en: HELP_EN }
const ids = (book: readonly HelpGroup[]): string[][] => book.map((g) => g.sections.map((s) => s.id))

describe('ヘルプの章の一覧', () => {
  it.each(LANGS)('%s は日本語と同じ章を同じ並びで持つ', (lang) => {
    expect(ids(BOOKS[lang])).toEqual(ids(HELP_JA))
  })
})

describe('章の中の見出し', () => {
  const dir = (lang: string): string => join(__dirname, 'sections', lang)
  const files = readdirSync(dir('ja')).filter((f) => f.endsWith('.tsx'))
  const headingIds = (lang: string, file: string): string[] =>
    [...readFileSync(join(dir(lang), file), 'utf8').matchAll(/<H3 id="([^"]+)">/g)].map((m) => m[1])

  it.each(files)('%s は日英で同じ id を同じ並びで持つ', (file) => {
    expect(headingIds('en', file)).toEqual(headingIds('ja', file))
  })

  it.each(LANGS.flatMap((lang) => files.map((file) => [lang, file])))(
    '%s/%s は h3 をすべて H3 で書き、id は英語の kebab-case で重ならない',
    (lang, file) => {
      const ids = headingIds(lang, file)
      expect(readFileSync(join(dir(lang), file), 'utf8')).not.toMatch(/<h3[\s>]/)
      for (const id of ids) expect(id).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/)
      expect(new Set(ids).size).toBe(ids.length)
    }
  )
})
