import { useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import { t } from '../../../src/core/i18n'
import type { Lang } from '../../../src/core/i18n'
import {
  execKindFor,
  itemAt,
  itemLabel,
  pathKey,
  resolveSelections
} from '../../../src/core/page/items'
import type { Project } from '../../../src/core/config/types'
import type { UpdateState, UpdateView } from '../../../src/core/update/update'
import { Console } from '../../../src/renderer/src/features/console/Console'
import { EmbedContext } from '../../../src/renderer/src/features/embed/embedContext'
import type { EmbedContextValue } from '../../../src/renderer/src/features/embed/embedContext'
import { Icon } from '../../../src/renderer/src/shared/ui/Icon'
import { InfoPage } from '../../../src/renderer/src/features/info/InfoPage'
import { ItemList } from '../../../src/renderer/src/features/page/PageView'
import { PageContext } from '../../../src/renderer/src/features/page/pageContext'
import type { PageContextValue } from '../../../src/renderer/src/features/page/pageContext'
import { SelectContext } from '../../../src/renderer/src/features/page/selectContext'
import { SoundContext } from '../../../src/renderer/src/features/media/soundContext'
import type { SoundContextValue } from '../../../src/renderer/src/features/media/soundContext'
import { Tooltip } from '../../../src/renderer/src/shared/ui/Tooltip'
import type { SelectContextValue } from '../../../src/renderer/src/features/page/selectContext'
import { DEFAULT_OPEN_SCHEMES } from '../../../src/core/open/schemes'
import { useConsole } from '../../../src/renderer/src/features/console/useConsole'
import { useSound } from '../../../src/renderer/src/features/media/useSound'
import { SITE } from '../i18n'
import { DEMO_CONSOLE_RULES, DEMO_ITEMS, DEMO_WORK_DIR } from '../try/demo'
import {
  clickedLabel,
  expandDemo,
  explain,
  explainGit,
  explainTab,
  explainUpdate,
  findDemo,
  gitActionLabel,
  updateActionLabel
} from '../try/explain'
import type { DemoTab } from '../try/explain'
import {
  fakePlatform,
  fakeRun,
  installFakeLauncher,
  LINE_DELAY,
  stopFakeRun
} from '../try/fakeLauncher'
import { DocLinkContext } from '../try/docLinks'
import type { DocTitles } from '../try/docLinks'
import { fakeGit, GIT_DEMO } from '../try/gitDemo'
import { isMediaTab, mediaFileUrl, mediaListings, mediaTab } from '../try/mediaDemo'
import { DEMO_CURRENT, fakeUpdate } from '../try/updateDemo'
import { useChat } from '../try/useChat'
import { OpenHere } from './OpenHere'
import { ChatView } from './TryChat'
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

const noSubscribe = (): (() => void) => () => {}
const viewerPlatform = (): string => (navigator.userAgent.includes('Mac') ? 'darwin' : 'win32')

export function TryLauncher({
  lang,
  docTitles
}: {
  lang: Lang
  /** 吹き出しの末尾の、説明へのリンクの文字（ビルド時に try/docTitles.tsx で作る） */
  docTitles: DocTitles
}): React.JSX.Element {
  const docs = useMemo(() => ({ lang, titles: docTitles }), [lang, docTitles])
  return (
    <WebHelp lang={lang}>
      <DocLinkContext.Provider value={docs}>
        <Demo lang={lang} />
      </DocLinkContext.Provider>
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

  const [tab, setTab] = useState<DemoTab>('main')
  const [values, setValues] = useState<Record<string, string>>({})
  const chat = useChat(m.welcome)
  const consoleState = useConsole(DEMO_CONSOLE_RULES)
  const { counts, runs, reportError } = consoleState
  const running = new Set(
    runs.flatMap((r) => (r.path && r.pageId === tab ? [pathKey(r.path)] : []))
  )

  // git の表の仮の状態はページを開いている間だけ持つ（描くたびに作り直さない）。
  // 言語はページごとに決まり、chat.say は最初のものでも吹き出しを足せる。OS は installFakeLauncher が覚えた値（fakePlatform）を読む
  const gitDemo = GIT_DEMO[lang]
  const [git] = useState(() =>
    fakeGit({
      platform: fakePlatform,
      lang,
      run: (start, lines, onExit) => fakeRun(start, lines, 0, LINE_DELAY, onExit),
      notify: (event) =>
        chat.say(m.clicked(gitActionLabel(event, lang)), explainGit(event, fakePlatform(), lang), {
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
        chat.say(m.clicked(updateActionLabel(event)), explainUpdate(event, fakePlatform(), lang))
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
      images: {},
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

  const openTab = (next: DemoTab): void => {
    if (next === tab) return
    setTab(next)
    const said = explainTab(next, lang)
    if (said) chat.say(said.action, said.reply)
  }

  const tabs: { id: DemoTab; icon: string; label: string }[] = [
    { id: 'main', icon: 'house', label: m.mainTab },
    { id: 'git', icon: 'git-branch', label: 'git' },
    { id: 'gallery', icon: 'images', label: m.galleryTab },
    { id: 'sounds', icon: 'list-music', label: m.soundsTab },
    { id: 'info', icon: 'monitor', label: 'Info' }
  ]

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
        {/* 確認・履歴などのオーバーレイは、この枠の中に重ねる（src/renderer/src/shared/overlay.ts） */}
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
            {tabs.map((entry) => (
              <button
                key={entry.id}
                type="button"
                className={tab === entry.id ? 'tab active' : 'tab'}
                onClick={() => openTab(entry.id)}
              >
                <Icon name={entry.icon} />
                {entry.label}
              </button>
            ))}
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
