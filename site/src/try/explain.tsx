// 体験ページで押したときに、チャットに出す「押したもの」と「アプリで起こること」

import type { ReactNode } from 'react'
import { t } from '../../../src/core/i18n'
import type { Lang } from '../../../src/core/i18n'
import { expandSelect, expandVariables, usedVariables } from '../../../src/core/config/expand'
import { buildUrl, execKindFor, itemLabel } from '../../../src/core/page/items'
import type { ExecKind } from '../../../src/core/run/types'
import type { Item } from '../../../src/core/page/types'
import { LATEST_RELEASE_PAGE } from '../../../src/core/update/update'
import { Code } from '../../../src/renderer/src/help/parts'
import { DocLinks } from '../components/DocLinks'
import { OpenHere } from '../components/OpenHere'
import { SITE } from '../i18n'
import { DEMO_WORK_DIR } from './demo'
import type { DemoItem } from './demo'
import { GIT_DEMO } from './gitDemo'
import type { GitDemoEvent } from './gitDemo'
import { mediaTab } from './mediaDemo'
import type { MediaTab } from './mediaDemo'
import { DEMO_NEXT } from './updateDemo'
import type { UpdateDemoEvent } from './updateDemo'

/** Office の種類ごとのアプリの名前（src/core/open/office.ts。Mac は Microsoft の付く名前） */
const OFFICE_APPS: Record<'excel' | 'powerpoint' | 'word', string> = {
  excel: 'Excel',
  powerpoint: 'PowerPoint',
  word: 'Word'
}

/** 吹き出しに出す、押したボタンの名前。アイコンだけのボタンはツールチップ */
export function clickedLabel(item: Item, platform: string): string {
  if ('label' in item && item.label === '' && item.tooltip) return item.tooltip
  return itemLabel(item, platform)
}

/** 実行系の種類ごとに、アプリが起動するもの（src/core/run/runner.ts の commands の先頭の候補） */
const SHELLS: Record<ExecKind, Record<string, string>> = {
  bat: { win32: 'cmd.exe', darwin: 'cmd.exe' },
  sh: { win32: 'Git Bash', darwin: 'bash' },
  powershell: { win32: 'pwsh', darwin: 'pwsh' },
  python: { win32: 'py', darwin: 'python3' }
}

/** git の表で押したものの名前（吹き出しの「〜を押した」） */
export function gitActionLabel(event: GitDemoEvent, lang: Lang): string {
  const g = t().git
  const what =
    event.type === 'run'
      ? event.action === 'checkout'
        ? `${g.switchBranch}: ${event.branch}`
        : { clone: g.clone, pull: g.pull, reset: g.resetTip, resetClean: g.resetCleanTip }[
            event.action
          ]
      : event.type === 'log'
        ? g.logTip(30)
        : event.type === 'tool'
          ? GIT_DEMO[lang].toolLabel
          : event.target === 'web'
            ? g.web('GitHub')
            : event.target === 'folder'
              ? g.folder
              : g.terminal
  return `${event.name}: ${what}`
}

/** git の表で押したときに起こること */
export function explainGit(event: GitDemoEvent, platform: string, lang: Lang): ReactNode {
  const m = SITE[lang].try.git
  const win = platform === 'win32'
  switch (event.type) {
    case 'run':
      return (
        <>
          <p>{m.run[event.action]}</p>
          <p>{m.runAfter}</p>
          <DocLinks to={['gitActions']} />
        </>
      )
    case 'log':
      return (
        <>
          <p>{m.log}</p>
          <DocLinks to={['gitActions']} />
        </>
      )
    case 'tool':
      return (
        <>
          <p>{m.tool}</p>
          <DocLinks to={['gitTool']} />
        </>
      )
    case 'open':
      return (
        <>
          <p>
            {event.target === 'web'
              ? m.web
              : event.target === 'folder'
                ? m.folder(win ? SITE[lang].try.explorer : SITE[lang].try.finder)
                : m.terminal(win ? 'Windows Terminal' : m.macTerminal)}
          </p>
          <Code>{event.url}</Code>
          <DocLinks to={['gitActions']} />
        </>
      )
  }
}

/** アップデートの欄で押したものの名前（吹き出しの「〜を押した」） */
export function updateActionLabel(event: UpdateDemoEvent): string {
  const u = t().update
  switch (event.type) {
    case 'check':
      return u.check
    case 'page':
      return u.available(DEMO_NEXT)
    case 'download':
      return u.download
    case 'apply':
      return t().confirmButtons[event.open ? 0 : 1]
  }
}

/** アップデートの欄で押したときに起こること（Windows はインストール版、Mac は dmg） */
export function explainUpdate(event: UpdateDemoEvent, platform: string, lang: Lang): ReactNode {
  const m = SITE[lang].try
  const u = m.update
  const win = platform === 'win32'
  switch (event.type) {
    case 'check':
      return (
        <>
          <p>{u.check(DEMO_NEXT)}</p>
          <DocLinks to={['update']} />
        </>
      )
    case 'page':
      return (
        <>
          <p>{u.page}</p>
          <OpenHere href={LATEST_RELEASE_PAGE} label={m.tryOpen} />
          <DocLinks to={['update']} />
        </>
      )
    case 'download':
      return (
        <>
          {win ? (
            <>
              <p>{u.install}</p>
              <p>{u.portable}</p>
            </>
          ) : (
            <p>{u.open}</p>
          )}
          <DocLinks to={['update']} />
        </>
      )
    case 'apply':
      return (
        <>
          <p>{event.open ? (win ? u.applyInstall : u.applyOpen) : u.cancel}</p>
          <DocLinks to={['update']} />
        </>
      )
  }
}

/** 押した項目の定義（書き方・出力の例）。グループの中のボタンは、そのボタンの分 */
export function findDemo(demo: DemoItem[], item: Item): DemoItem | undefined {
  for (const d of demo) {
    const found = d.item === item ? d : d.children && findDemo(d.children, item)
    if (found) return found
  }
  return undefined
}

/**
 * 押した項目について、アプリで起こることの説明。説明の無い項目（見出しなど）は undefined。
 * demo は押した項目の定義
 */
export function explain(
  item: Item,
  demo: DemoItem | undefined,
  platform: string,
  values: Record<string, string>,
  lang: Lang
): ReactNode | undefined {
  const m = SITE[lang].try
  if (!demo) return undefined
  const expand = (v: string): string => expandSelect(v, values).value

  if (item.kind === 'url') {
    const params = Object.fromEntries(
      Object.entries(item.params ?? {}).map(([k, v]) => [k, expand(v)])
    )
    const url = buildUrl(expand(item.url), params)
    return (
      <>
        <p>{m.url}</p>
        {demo.note && <p>{demo.note}</p>}
        <code className="s-try-value">{url}</code>
        {isExample(url) ? <p>{m.example}</p> : <OpenHere href={url} label={m.tryOpen} />}
        <DocLinks to={['url']} />
      </>
    )
  }

  if (item.kind === 'open') {
    const isFile = /\.[a-z0-9]+$/i.test(item.path)
    const app = platform === 'win32' ? m.explorer : m.finder
    return (
      <>
        <p>{isFile ? m.file : m.folder(app)}</p>
        <code className="s-try-value">{workPath(item.path, platform)}</code>
        <DocLinks to={['open']} />
      </>
    )
  }

  if (item.kind === 'excel' || item.kind === 'powerpoint' || item.kind === 'word') {
    const app = OFFICE_APPS[item.kind]
    return (
      <>
        {platform === 'win32' ? (
          <p>{item.readonly ? m.officeRead(app) : m.officeEdit(app)}</p>
        ) : (
          <p>
            {m.officeOpen(`Microsoft ${app}`)}
            {m.officeMac}
          </p>
        )}
        <code className="s-try-value">{workPath(item.path, platform)}</code>
        <DocLinks to={['office']} />
      </>
    )
  }

  if (item.kind === 'exec') {
    const kind = execKindFor(item.scripts, platform)
    if (!kind) return undefined
    const label = itemLabel(item, platform)
    const script = item.scripts[kind] ?? ''
    const used = usedVariables(script)
    const code = demo.exitCode ?? 0
    return (
      <>
        {item.confirm && <p>{m.confirmed}</p>}
        <p>{m.exec(SHELLS[kind][platform] ?? kind)}</p>
        {used.length > 0 && (
          <>
            <p>{m.expanded(used.join('・'))}</p>
            <code className="s-try-value">{expandDemo(script, platform, values).trimEnd()}</code>
          </>
        )}
        <p>{m.console}</p>
        {code !== 0 && <p>{m.failed}</p>}
        {demo.lineDelay !== undefined && <p>{m.stoppable(t().console.stop(label))}</p>}
        <DocLinks
          to={[
            'commands',
            ...(used.length > 0 ? (['variables'] as const) : []),
            ...(code !== 0 ? (['console'] as const) : [])
          ]}
        />
      </>
    )
  }
  return undefined
}

/** 設定の変数を、体験ページの仮の値で置き換える（launcherDir・workDir は仮の作業フォルダ、環境変数は無し） */
export function expandDemo(
  script: string,
  platform: string,
  values: Record<string, string>
): string {
  const dir = DEMO_WORK_DIR[platform]
  return expandVariables(script, { launcherDir: dir, workDir: dir, env: {}, select: values }).value
}

/** 例のためのドメイン（RFC 2606）。開いても何もないので「開いてみる」を出さない */
const isExample = (url: string): boolean => /^https?:\/\/([^/]+\.)?example\.com\//.test(url)

/** 作業フォルダから数えたパス（仮の作業フォルダの場所で） */
function workPath(path: string, platform: string): string {
  const sep = platform === 'win32' ? '\\' : '/'
  return `${DEMO_WORK_DIR[platform]}${sep}${path.replaceAll('/', sep)}`
}

export type DemoTab = 'main' | 'git' | MediaTab | 'info'

/** タブを開いたときの吹き出し（押したものと説明）。メインのタブでは何も出さない */
export function explainTab(
  tab: DemoTab,
  lang: Lang
): { action: string; reply: ReactNode } | undefined {
  const m = SITE[lang].try
  switch (tab) {
    case 'main':
      return undefined
    case 'git':
      return {
        action: m.openedTab('git'),
        reply: (
          <>
            <p>{m.git.tab}</p>
            <Code lang="yaml">{GIT_DEMO[lang].yaml}</Code>
            <p>{m.git.press}</p>
            <DocLinks to={['git']} />
          </>
        )
      }
    case 'info':
      return {
        action: m.openedTab('Info'),
        reply: (
          <>
            <p>{m.info}</p>
            <p>{m.infoCopy(t().info.copyText)}</p>
            <p>{m.infoUpdate(t().update.check)}</p>
            <DocLinks to={['info']} />
          </>
        )
      }
    default:
      return {
        action: m.openedTab(tab === 'gallery' ? m.galleryTab : m.soundsTab),
        reply: (
          <>
            <p>{m[tab].tab}</p>
            <Code lang="yaml">{mediaTab(tab, lang).yaml}</Code>
            <p>{m[tab].press}</p>
            <DocLinks to={[tab]} />
          </>
        )
      }
  }
}
