// 体験ページの吹き出しから飛ぶ、説明の章と見出し（docs/<章>/#<見出しの id>）

import { createContext } from 'react'
import type { Lang } from '../../../src/core/i18n'

/** 飛ぶ先。`章` か `章#見出しの id`（ヘルプの H3 の id） */
export const DOC_LINKS = {
  url: 'items#url',
  open: 'items#open',
  office: 'items#office',
  commands: 'items#commands',
  variables: 'variables',
  console: 'console',
  git: 'git',
  gitActions: 'git#actions',
  gitTool: 'git#scm-open',
  gallery: 'media#gallery',
  sounds: 'media#sounds',
  info: 'info',
  update: 'update'
} as const

export type DocKey = keyof typeof DOC_LINKS

/** 飛ぶ先ごとのリンクの文字（「章 › 見出し」。ビルド時に docTitles.tsx で作る） */
export type DocTitles = Record<DocKey, string>

export const DocLinkContext = createContext<{ lang: Lang; titles: DocTitles } | undefined>(
  undefined
)

/** 飛ぶ先の URL のサイト内のパス（docs/<章>/#<id>） */
export function docPath(key: DocKey): string {
  const [chapter, id] = DOC_LINKS[key].split('#')
  return `docs/${chapter}/${id ? `#${id}` : ''}`
}
