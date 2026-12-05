import { useEffect, useState } from 'react'
import type { ProjectView } from '../../../core/config/types'
import { setLang } from '../../../core/i18n'
import { folderName } from '../../../core/shared/paths'

/** 開いている案件。設定ファイルが変わって読み直したら、JS が項目の状態を変えたら差し替わる。読み込み中は undefined */
export function useProjectView(): ProjectView | undefined {
  const [view, setView] = useState<ProjectView>()
  useEffect(() => {
    // 描く前に言語を合わせる（文言は描くときに t() で引く）
    const apply = (v: ProjectView | undefined): void => {
      if (v?.lang) {
        setLang(v.lang)
        // 日本語の文節での改行（help.css の auto-phrase）は lang が要る
        document.documentElement.lang = v.lang
      }
      setView(v)
    }
    window.launcher.loadProject().then(apply)
    const offChanged = window.launcher.onProjectChanged(apply)
    // JS が変えた select の値・押せない項目
    const offState = window.launcher.onStateChanged((state) => setView((v) => v && { ...v, state }))
    return () => {
      offChanged()
      offState()
    }
  }, [])
  return view
}

/** 閉じる前の beforeClose を待っているか（しばらく終わらないときにメインが知らせる） */
export function useClosing(): boolean {
  const [closing, setClosing] = useState(false)
  useEffect(() => window.launcher.onClosing(() => setClosing(true)), [])
  return closing
}

/** ウィンドウタイトル（案件の title、無ければ案件フォルダの名前） */
export function useWindowTitle(view: ProjectView | undefined): string {
  const dir = view?.launcherDir
  const title = view?.project?.title ?? (dir ? folderName(dir) : undefined) ?? 'WorkLauncher'
  useEffect(() => {
    document.title = title
  }, [title])
  return title
}
