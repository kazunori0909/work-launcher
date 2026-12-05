import { useState } from 'react'
import type { UpdateView } from '../../../../core/update/update'
import { Icon } from '../../shared/ui/Icon'
import { t } from '../../../../core/i18n'
import { askConfirm } from '../../shared/confirm'

/** Info の操作の行の右に出すアップデートの欄。いまのバージョン・確かめた結果・ボタンを1行に収める */
export function UpdateBar({ view }: { view: UpdateView }): React.JSX.Element {
  const [error, setError] = useState<string>()
  const { state, action } = view
  const downloading = state.status === 'downloading'
  const available = state.status === 'available' || downloading

  // 落として照らしたら、終了してよいか確かめる。キャンセルなら終えずに、落としたファイルをフォルダで見せる
  const install = async (): Promise<void> => {
    setError(undefined)
    const r = await window.launcher.downloadUpdate()
    if (r.error) return setError(r.error)
    if (!r.ready) return
    const ok = await askConfirm(
      action === 'install' ? t().update.confirmInstall : t().update.confirmOpen
    )
    const applied = await window.launcher.applyUpdate(ok)
    if (applied.error) setError(applied.error)
  }

  const status = (): string | undefined => {
    switch (state.status) {
      case 'checking':
        return t().update.checking
      case 'latest':
        return t().update.latest
      case 'error':
        return t().update.failed
      case 'available':
        return t().update.available(state.version)
      case 'downloading':
        return t().update.downloading(
          state.received === undefined ? '' : `${Math.round(state.received * 100)}%`
        )
      default:
        return undefined
    }
  }

  const note = {
    install: t().update.installNote,
    open: t().update.openNote,
    page: t().update.pageNote
  }[action]
  const message = error ?? status()
  // 確かめられなかった理由は、ツールチップで見せる
  const detail = state.status === 'error' && !error ? state.message : undefined
  const tone = error || state.status === 'error' ? ' error' : available ? ' available' : ''

  return (
    <div className="update-bar">
      {/* 何のアップデートかが分かるように、アプリの名前といまのバージョンを添える */}
      <span className="update-app">WorkLauncher {view.current}</span>
      {available && !error ? (
        // 知らせの文言を、変更内容（Release のページ）へのリンクにする
        <button
          className="update-status available"
          title={t().update.releaseNotes}
          onClick={() => window.launcher.openUpdatePage()}
        >
          {message}
        </button>
      ) : (
        message && (
          <span className={`update-status${tone}`} title={detail}>
            {message}
          </span>
        )
      )}
      {/* ボタンはアイコンだけにし、何をするかはツールチップで見せる */}
      {available ? (
        <button
          className="item primary"
          onClick={install}
          disabled={downloading}
          title={`${t().update.download}\n${note}`}
          aria-label={t().update.download}
        >
          <Icon name={action === 'page' ? 'external-link' : 'download'} size={14} />
        </button>
      ) : (
        <button
          className="item"
          onClick={() => window.launcher.checkUpdate()}
          disabled={state.status === 'checking'}
          title={t().update.check}
          aria-label={t().update.check}
        >
          <Icon name="circle-arrow-up" size={14} />
        </button>
      )}
    </div>
  )
}
