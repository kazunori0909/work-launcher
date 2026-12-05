import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import type { ReactNode } from 'react'
import { t } from '../../../src/core/i18n'
import type { Lang } from '../../../src/core/i18n'
import {
  buildUrl,
  execKindFor,
  expandSelect,
  itemAt,
  itemLabel,
  pathKey,
  resolveSelections
} from '../../../src/core/items'
import type { RunEvent } from '../../../src/core/ipc'
import type { ExecKind, Item, Project } from '../../../src/core/types'
import { LATEST_RELEASE_PAGE } from '../../../src/core/update'
import type { UpdateState, UpdateView } from '../../../src/core/update'
import { Console } from '../../../src/renderer/src/components/Console'
import { EmbedContext } from '../../../src/renderer/src/components/embedContext'
import type { EmbedContextValue } from '../../../src/renderer/src/components/embedContext'
import { Icon } from '../../../src/renderer/src/components/Icon'
import { InfoPage } from '../../../src/renderer/src/components/InfoPage'
import { ItemList } from '../../../src/renderer/src/components/PageView'
import { PageContext } from '../../../src/renderer/src/components/pageContext'
import type { PageContextValue } from '../../../src/renderer/src/components/pageContext'
import { SelectContext } from '../../../src/renderer/src/components/selectContext'
import { SoundContext } from '../../../src/renderer/src/components/soundContext'
import type { SoundContextValue } from '../../../src/renderer/src/components/soundContext'
import { Tooltip } from '../../../src/renderer/src/components/Tooltip'
import type { SelectContextValue } from '../../../src/renderer/src/components/selectContext'
import { DEFAULT_OPEN_SCHEMES } from '../../../src/core/schemes'
import { Code } from '../../../src/renderer/src/help/parts'
import { useConsole } from '../../../src/renderer/src/hooks/useConsole'
import { useSound } from '../../../src/renderer/src/hooks/useSound'
import { SITE } from '../i18n'
import { DEMO_CONSOLE_RULES, DEMO_ITEMS, DEMO_WORK_DIR, demoInfo } from '../try/demo'
import type { DemoItem } from '../try/demo'
import { fakeGit, GIT_DEMO } from '../try/gitDemo'
import type { GitDemoEvent } from '../try/gitDemo'
import { MEDIA_TABS, mediaFileUrl, mediaListings, mediaTab } from '../try/mediaDemo'
import type { MediaTab } from '../try/mediaDemo'
import { DEMO_CURRENT, DEMO_NEXT, fakeUpdate } from '../try/updateDemo'
import type { UpdateDemoEvent } from '../try/updateDemo'
import { WebHelp } from './WebHelp'

// 体験ページ。左はアプリの部品で描いたランチャーの画面、右は押したときに起こることのチャット。
// 何も実行しない。window.launcher を仮のものにして、アプリの InfoPage・コンソール（useConsole・Console）をそのまま描く。
// Info は getInfo が仮の値を返し、コンソールは onRunEvent に仮の実行の知らせ（開始・出力・終了）を流す。
// Info のアップデートの欄は、新しいバージョン（架空）があることにして動かす

const PLATFORMS = [
  { value: 'win32', label: 'Windows' },
  { value: 'darwin', label: 'macOS' }
] as const

const osName = (platform: string): string =>
  PLATFORMS.find((p) => p.value === platform)?.label ?? platform

/** Office の種類ごとのアプリの名前（src/core/office.ts。Mac は Microsoft の付く名前） */
const OFFICE_APPS: Record<'excel' | 'powerpoint' | 'word', string> = {
  excel: 'Excel',
  powerpoint: 'PowerPoint',
  word: 'Word'
}

/** 吹き出しに出す、押したボタンの名前。アイコンだけのボタンはツールチップ */
function clickedLabel(item: Item, platform: string): string {
  if ('label' in item && item.label === '' && item.tooltip) return item.tooltip
  return itemLabel(item, platform)
}

/** 実行系の種類ごとに、アプリが起動するもの（src/core/runner.ts の commands の先頭の候補） */
const SHELLS: Record<ExecKind, Record<string, string>> = {
  bat: { win32: 'cmd.exe', darwin: 'cmd.exe' },
  sh: { win32: 'Git Bash', darwin: 'bash' },
  powershell: { win32: 'pwsh', darwin: 'pwsh' },
  python: { win32: 'py', darwin: 'python3' }
}

const noSubscribe = (): (() => void) => () => {}
const viewerPlatform = (): string => (navigator.userAgent.includes('Mac') ? 'darwin' : 'win32')
/** 相手の吹き出しが出るまでの間（入力中の表示を見せる） */
const REPLY_DELAY = 600

/** コンソールに出力を1行ずつ流す間（既定） */
const LINE_DELAY = 350

/**
 * window.launcher を仮のものにする。InfoPage は描いた直後に getInfo を、useConsole は onRunEvent を呼ぶので、
 * 描く前に差し替える
 */
let fakePlatform = 'win32'
const runListeners = new Set<(event: RunEvent) => void>()
function installFakeLauncher(platform: string, extra: Record<string, unknown>): void {
  fakePlatform = platform
  if (typeof window === 'undefined') return
  Object.assign(window, {
    launcher: {
      ...extra,
      getInfo: () =>
        new Promise((resolve) => setTimeout(() => resolve(demoInfo(fakePlatform)), 400)),
      onRunEvent: (listener: (event: RunEvent) => void) => {
        runListeners.add(listener)
        return () => runListeners.delete(listener)
      }
    }
  })
}
const emitRun = (event: RunEvent): void => runListeners.forEach((l) => l(event))

/** 仮の実行。出力を1行ずつ流してから終わる（実行ごとのタイマーは止めるときに消す） */
let nextRunId = 1
const runTimers = new Map<number, number[]>()

/** 仮の実行を始めて runId を返す。onExit は終わったときに（知らせる前に）呼ぶ */
function fakeRun(
  start: Omit<Extract<RunEvent, { type: 'start' }>, 'type' | 'runId'>,
  lines: string[],
  code: number,
  delay = LINE_DELAY,
  onExit?: () => void
): number {
  const runId = nextRunId++
  const { label } = start
  emitRun({ type: 'start', runId, ...start })
  const timers = lines.map((line, i) =>
    window.setTimeout(
      () => emitRun({ type: 'output', runId, stream: 'stdout', lines: [line] }),
      delay * (i + 1)
    )
  )
  timers.push(
    window.setTimeout(
      () => {
        runTimers.delete(runId)
        onExit?.()
        emitRun({ type: 'exit', runId, label, code, signal: null })
      },
      delay * (lines.length + 1)
    )
  )
  runTimers.set(runId, timers)
  return runId
}

function stopFakeRun(runId: number, label: string): void {
  runTimers.get(runId)?.forEach(clearTimeout)
  runTimers.delete(runId)
  emitRun({ type: 'exit', runId, label, code: null, signal: 'SIGTERM' })
}

/** 吹き出し。user は右から（押した操作）、app は左から（起こること） */
interface Bubble {
  id: number
  side: 'user' | 'app'
  body: ReactNode
}

type Tab = 'main' | 'git' | MediaTab | 'info'

const isMediaTab = (tab: string): tab is MediaTab => (MEDIA_TABS as readonly string[]).includes(tab)

/** git の表で押したものの名前（吹き出しの「〜を押した」） */
function gitActionLabel(event: GitDemoEvent, lang: Lang): string {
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
function explainGit(event: GitDemoEvent, platform: string, lang: Lang): ReactNode {
  const m = SITE[lang].try.git
  const win = platform === 'win32'
  switch (event.type) {
    case 'run':
      return (
        <>
          <p>{m.run[event.action]}</p>
          <p>{m.runAfter}</p>
        </>
      )
    case 'log':
      return <p>{m.log}</p>
    case 'tool':
      return <p>{m.tool}</p>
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
        </>
      )
  }
}

/** アップデートの欄で押したものの名前（吹き出しの「〜を押した」） */
function updateActionLabel(event: UpdateDemoEvent): string {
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
function explainUpdate(event: UpdateDemoEvent, platform: string, lang: Lang): ReactNode {
  const m = SITE[lang].try
  const u = m.update
  const win = platform === 'win32'
  switch (event.type) {
    case 'check':
      return <p>{u.check(DEMO_NEXT)}</p>
    case 'page':
      return (
        <>
          <p>{u.page}</p>
          <OpenHere href={LATEST_RELEASE_PAGE} label={m.tryOpen} />
        </>
      )
    case 'download':
      return win ? (
        <>
          <p>{u.install}</p>
          <p>{u.portable}</p>
        </>
      ) : (
        <p>{u.open}</p>
      )
    case 'apply':
      return <p>{event.open ? (win ? u.applyInstall : u.applyOpen) : u.cancel}</p>
  }
}

export function TryLauncher({ lang }: { lang: Lang }): React.JSX.Element {
  return (
    <WebHelp lang={lang}>
      <Demo lang={lang} />
    </WebHelp>
  )
}

function Demo({ lang }: { lang: Lang }): React.JSX.Element {
  const m = SITE[lang].try
  const demo = DEMO_ITEMS[lang]
  const items = useMemo(() => demo.map((d) => d.item), [demo])

  // 既定は見ている人の OS。ビルド時と hydration 中は Windows で描く
  const detected = useSyncExternalStore(noSubscribe, viewerPlatform, () => 'win32')
  const [chosen, setChosen] = useState<string>()
  const platform = chosen ?? detected

  const [tab, setTab] = useState<Tab>('main')
  const [values, setValues] = useState<Record<string, string>>({})
  const chat = useChat(m.welcome)
  const consoleState = useConsole(DEMO_CONSOLE_RULES)
  const { counts, runs, reportError } = consoleState
  const running = new Set(
    runs.flatMap((r) => (r.path && r.pageId === tab ? [pathKey(r.path)] : []))
  )

  // git の表の仮の状態はページを開いている間だけ持つ（描くたびに作り直さない）。
  // 言語はページごとに決まり、chat.say は最初のものでも吹き出しを足せる。OS は installFakeLauncher が覚えた値を読む
  const gitDemo = GIT_DEMO[lang]
  const [git] = useState(() =>
    fakeGit({
      platform: () => fakePlatform,
      lang,
      run: (start, lines, onExit) => fakeRun(start, lines, 0, LINE_DELAY, onExit),
      notify: (event) =>
        chat.say(m.clicked(gitActionLabel(event, lang)), explainGit(event, fakePlatform, lang), {
          yaml: event.yaml,
          code: event.commands?.join('\n')
        })
    })
  )
  const [updateState, setUpdateState] = useState<UpdateState>({ status: 'idle' })
  const [update] = useState(() =>
    fakeUpdate({
      setState: setUpdateState,
      notify: (event) =>
        chat.say(m.clicked(updateActionLabel(event)), explainUpdate(event, fakePlatform, lang))
    })
  )
  const updateView = useMemo<UpdateView>(
    () => ({
      current: DEMO_CURRENT,
      action: platform === 'win32' ? 'install' : 'open',
      state: updateState
    }),
    [platform, updateState]
  )
  installFakeLauncher(platform, {
    ...git,
    ...update,
    // sounds の見出しのフォルダ名を押したとき（音声でないファイルは、この体験ページでは出さない）
    galleryOpen: (pageId: string, path: number[], file: string) => {
      const item = isMediaTab(pageId) ? mediaTab(pageId, lang).items[path[0]] : undefined
      const folder = item?.kind === 'gallery' || item?.kind === 'sounds' ? item.path : ''
      const app = platform === 'win32' ? m.explorer : m.finder
      chat.say(m.clicked(file || folder), <p>{file ? m.file : m.folder(app)}</p>)
      return Promise.resolve({})
    }
  })
  const gitPage = useMemo<PageContextValue>(
    () => ({
      pageId: 'git',
      gitFetch: 0,
      gitTools: [{ label: gitDemo.toolLabel, icon: 'code', index: 0 }],
      onError: (message) => reportError(`■ ${message}`)
    }),
    [gitDemo, reportError]
  )

  // ギャラリー・サウンドのタブの中身。並べ方はアプリと同じ listGallery で決める
  const [galleries, setGalleries] = useState<EmbedContextValue['galleries']>({})
  useEffect(() => {
    let alive = true
    void mediaListings().then((g) => alive && setGalleries(g))
    return () => {
      alive = false
    }
  }, [])
  const mediaPage = useMemo<PageContextValue>(
    () => ({
      pageId: tab,
      gitFetch: 0,
      gitTools: [],
      onError: (message) => reportError(message)
    }),
    [tab, reportError]
  )
  const [sound, setSound] = useSound()
  const soundContext = useMemo<SoundContextValue>(
    () => ({ sound, onChange: setSound }),
    [sound, setSound]
  )

  const selections = useMemo<SelectContextValue>(() => {
    const project: Project = {
      styles: [],
      scripts: [],
      pages: [{ id: 'main', items }],
      info: { env: [], tools: [], registry: [] }
    }
    return {
      values: resolveSelections(project, values),
      onChange: (item, value) => setValues((v) => ({ ...v, [item.name]: value }))
    }
  }, [items, values])

  const embed = useMemo<EmbedContextValue>(
    () => ({
      mdfiles: {},
      galleries,
      fileUrl: mediaFileUrl,
      openSchemes: DEFAULT_OPEN_SCHEMES,
      onLink: (href) =>
        chat.say(
          href,
          <>
            <p>{m.link}</p>
            <OpenHere href={href} label={m.tryOpen} />
          </>
        )
    }),
    [chat, m, galleries]
  )

  const activate = (path: number[]): void => {
    const item = itemAt(items, path)
    if (!item) return
    const found = findDemo(demo, item)
    const reply = explain(item, found, platform, selections.values, lang)
    if (reply) chat.say(m.clicked(clickedLabel(item, platform)), reply, { yaml: found?.yaml })
    const kind = item.kind === 'exec' ? execKindFor(item.scripts, platform) : undefined
    if (item.kind === 'exec' && kind && found) {
      fakeRun(
        {
          label: itemLabel(item, platform),
          pageId: 'main',
          path,
          kind,
          cwd: DEMO_WORK_DIR[platform],
          script: expandDemo(item.scripts[kind] ?? '', platform, selections.values)
        },
        found.output?.(platform) ?? [],
        found.exitCode ?? 0,
        found.lineDelay
      )
    }
  }

  const stop = (runId: number): void => {
    const label = runs.find((r) => r.runId === runId)?.label ?? ''
    stopFakeRun(runId, label)
    chat.say(m.clicked(t().console.stop(label)), <p>{m.stopped}</p>)
  }

  const openTab = (next: Tab): void => {
    if (next === tab) return
    setTab(next)
    if (next === 'git') {
      chat.say(
        m.openedTab('git'),
        <>
          <p>{m.git.tab}</p>
          <Code lang="yaml">{gitDemo.yaml}</Code>
          <p>{m.git.press}</p>
        </>
      )
    }
    if (isMediaTab(next)) {
      chat.say(
        m.openedTab(next === 'gallery' ? m.galleryTab : m.soundsTab),
        <>
          <p>{m[next].tab}</p>
          <Code lang="yaml">{mediaTab(next, lang).yaml}</Code>
          <p>{m[next].press}</p>
        </>
      )
    }
    if (next === 'info') {
      chat.say(
        m.openedTab('Info'),
        <>
          <p>{m.info}</p>
          <p>{m.infoCopy(t().info.copyText)}</p>
          <p>{m.infoUpdate(t().update.check)}</p>
        </>
      )
    }
  }

  const switchPlatform = (next: string): void => {
    if (next === platform) return
    setChosen(next)
    chat.say(m.switched(osName(next)), <p>{m.platform}</p>)
  }

  return (
    <div className="s-try">
      <div className="s-try-launcher">
        <div className="s-try-os" role="group" aria-label={m.os}>
          <span>{m.os}</span>
          {PLATFORMS.map((p) => (
            <button
              key={p.value}
              type="button"
              className={p.value === platform ? 'active' : undefined}
              aria-pressed={p.value === platform}
              onClick={() => switchPlatform(p.value)}
            >
              {p.label}
            </button>
          ))}
        </div>
        {/* 確認・履歴などのオーバーレイは、この枠の中に重ねる（src/renderer/src/lib/overlay.ts） */}
        <div className="s-try-window" data-overlay-host>
          <div className="s-window-bar">
            <i></i>
            <i></i>
            <i></i>
          </div>
          <header className="header">
            <span className="header-title">{m.project}</span>
            <span className="header-version">WorkLauncher</span>
          </header>
          <nav className="tabs">
            <button
              type="button"
              className={tab === 'main' ? 'tab active' : 'tab'}
              onClick={() => openTab('main')}
            >
              <Icon name="house" />
              {m.mainTab}
            </button>
            <button
              type="button"
              className={tab === 'git' ? 'tab active' : 'tab'}
              onClick={() => openTab('git')}
            >
              <Icon name="git-branch" />
              git
            </button>
            <button
              type="button"
              className={tab === 'gallery' ? 'tab active' : 'tab'}
              onClick={() => openTab('gallery')}
            >
              <Icon name="images" />
              {m.galleryTab}
            </button>
            <button
              type="button"
              className={tab === 'sounds' ? 'tab active' : 'tab'}
              onClick={() => openTab('sounds')}
            >
              <Icon name="list-music" />
              {m.soundsTab}
            </button>
            <button
              type="button"
              className={tab === 'info' ? 'tab active' : 'tab'}
              onClick={() => openTab('info')}
            >
              <Icon name="monitor" />
              Info
            </button>
            {!consoleState.open && counts.size > 0 && (
              <button
                type="button"
                className="console-toggle"
                onClick={() => consoleState.setOpen(true)}
              >
                {t().console.title}
                {runs.length > 0 && t().console.running(runs.length)}
              </button>
            )}
          </nav>
          <EmbedContext.Provider value={embed}>
            <SelectContext.Provider value={selections}>
              <main className="s-try-page">
                {tab === 'info' ? (
                  <>
                    {/* 画面だけを見た人が、自分の PC の情報を読まれたと思わないように */}
                    <p className="s-try-notice">
                      <Icon name="info" size={14} />
                      {m.infoNotice}
                    </p>
                    <InfoPage key={`${platform}-${lang}`} update={updateView} />
                  </>
                ) : isMediaTab(tab) ? (
                  <PageContext.Provider value={mediaPage}>
                    <SoundContext.Provider value={soundContext}>
                      <ItemList
                        items={mediaTab(tab, lang).items}
                        platform={platform}
                        running={running}
                        onActivate={() => {}}
                      />
                    </SoundContext.Provider>
                  </PageContext.Provider>
                ) : tab === 'git' ? (
                  <PageContext.Provider value={gitPage}>
                    <ItemList
                      items={[gitDemo.item]}
                      platform={platform}
                      running={running}
                      onActivate={() => {}}
                    />
                  </PageContext.Provider>
                ) : (
                  <ItemList
                    items={items}
                    platform={platform}
                    running={running}
                    onActivate={activate}
                  />
                )}
              </main>
            </SelectContext.Provider>
          </EmbedContext.Provider>
          {consoleState.open && (
            <Console
              lines={consoleState.lines}
              counts={counts}
              running={runs}
              onStop={(runId) => stop(runId)}
              onClear={consoleState.clear}
              onClose={() => consoleState.setOpen(false)}
            />
          )}
        </div>
      </div>
      <Tooltip />
      <ChatView title={m.chat} restart={m.restart} typing={m.typing} chat={chat} />
    </div>
  )
}

/** 押した項目の定義（書き方・出力の例）。グループの中のボタンは、そのボタンの分 */
function findDemo(demo: DemoItem[], item: Item): DemoItem | undefined {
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
function explain(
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
      </>
    )
  }
  return undefined
}

/** 設定の変数（アプリが実行する前に置き換えるもの。src/core/variables.ts と同じ形） */
const VARIABLE = /\$\{(launcherDir|workDir|env:[^}]+|select:[^}]+)\}/g

/** スクリプトに書かれた設定の変数（重なりを除いて、書かれた順） */
function usedVariables(script: string): string[] {
  return [...new Set([...script.matchAll(VARIABLE)].map((m) => m[0]))]
}

/**
 * 設定の変数を、体験ページの仮の値で置き換える。アプリの expandVariables は node:path を使うため
 * ブラウザでは読めない。体験ページで使う launcherDir・workDir・select だけを置き換える
 */
function expandDemo(script: string, platform: string, values: Record<string, string>): string {
  return expandSelect(script, values).value.replace(VARIABLE, (match, name: string) =>
    name === 'launcherDir' || name === 'workDir' ? DEMO_WORK_DIR[platform] : match
  )
}

/** 例のためのドメイン（RFC 2606）。開いても何もないので「開いてみる」を出さない */
const isExample = (url: string): boolean => /^https?:\/\/([^/]+\.)?example\.com\//.test(url)

/** 作業フォルダから数えたパス（仮の作業フォルダの場所で） */
function workPath(path: string, platform: string): string {
  const sep = platform === 'win32' ? '\\' : '/'
  return `${DEMO_WORK_DIR[platform]}${sep}${path.replaceAll('/', sep)}`
}

/** 説明の中の「このブラウザで開いてみる」（別のタブで開く） */
function OpenHere({ href, label }: { href: string; label: string }): React.JSX.Element {
  return (
    <a className="s-try-open" href={href} target="_blank" rel="noopener noreferrer">
      <Icon name="external-link" size={14} />
      {label}
    </a>
  )
}

interface Chat {
  bubbles: Bubble[]
  /** 相手の返事を待っている数（入力中の表示） */
  pending: number
  /** yaml は押した項目の書き方、code は動くコマンド（自分の吹き出しに添える） */
  say(action: string, reply: ReactNode, options?: { yaml?: string; code?: string }): void
  restart(): void
}

/** 押した操作をすぐに出し、少し置いてから説明を出す */
function useChat(welcome: string): Chat {
  const next = useRef(1)
  const timers = useRef<number[]>([])
  const first = useMemo<Bubble[]>(() => [{ id: 0, side: 'app', body: <p>{welcome}</p> }], [welcome])
  const [bubbles, setBubbles] = useState<Bubble[]>(first)
  const [pending, setPending] = useState(0)

  useEffect(() => () => timers.current.forEach(clearTimeout), [])

  return useMemo<Chat>(
    () => ({
      bubbles,
      pending,
      say(action, reply, options) {
        const id = next.current
        next.current += 2
        const body = (
          <>
            <p>{action}</p>
            {options?.yaml && <Code lang="yaml">{options.yaml}</Code>}
            {options?.code && <Code>{options.code}</Code>}
          </>
        )
        setBubbles((b) => [...b, { id, side: 'user', body }])
        setPending((n) => n + 1)
        timers.current.push(
          window.setTimeout(() => {
            setPending((n) => n - 1)
            setBubbles((b) => [...b, { id: id + 1, side: 'app', body: reply }])
          }, REPLY_DELAY)
        )
      },
      restart() {
        timers.current.forEach(clearTimeout)
        timers.current = []
        setPending(0)
        setBubbles(first)
      }
    }),
    [bubbles, pending, first]
  )
}

function ChatView({
  title,
  restart,
  typing,
  chat
}: {
  title: string
  restart: string
  typing: string
  chat: Chat
}): React.JSX.Element {
  const log = useRef<HTMLDivElement>(null)
  // 新しい吹き出しが見えるよう、チャットの中だけを送る（ページはスクロールさせない）。
  // 説明が長くても押した操作（書き方）から読めるよう、最後の自分の吹き出しより下へは送らない
  useEffect(() => {
    const el = log.current
    if (!el) return
    const users = el.querySelectorAll<HTMLElement>('.s-try-user')
    const last = users[users.length - 1]
    const bottom = el.scrollHeight - el.clientHeight
    const top = last ? Math.min(bottom, last.offsetTop - 12) : bottom
    el.scrollTo({ top, behavior: 'smooth' })
  }, [chat.bubbles.length, chat.pending])

  return (
    <section className="s-try-chat" aria-label={title}>
      <div className="s-try-chat-head">
        <span>{title}</span>
        <button type="button" onClick={chat.restart}>
          {restart}
        </button>
      </div>
      <div className="s-try-chat-log" ref={log} aria-live="polite">
        {chat.bubbles.map((b) => (
          <div key={b.id} className={`s-try-bubble s-try-${b.side}`}>
            {b.body}
          </div>
        ))}
        {chat.pending > 0 && (
          <div className="s-try-bubble s-try-app s-try-typing" aria-label={typing}>
            <i></i>
            <i></i>
            <i></i>
          </div>
        )}
      </div>
    </section>
  )
}
