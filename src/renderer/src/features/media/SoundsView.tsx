import { useCallback, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { galleryKey } from '../../../../core/media/gallery'
import { folderName } from '../../../../core/shared/paths'
import { t } from '../../../../core/i18n'
import { SOUND_RATES } from '../../../../core/media/sound'
import type { GalleryFile, GalleryListing, GallerySection } from '../../../../core/media/types'
import type { Item } from '../../../../core/page/types'
import { useDismiss } from '../../shared/useDismiss'
import { widthStyle } from './itemWidth'
import {
  formatTime,
  play,
  playerState,
  readDuration,
  seekRatio,
  SHORT_SOUND,
  stop,
  usePlayer
} from './soundPlayer'
import { EmbedContext } from '../embed/embedContext'
import { Icon } from '../../shared/ui/Icon'
import { PageContext } from '../page/pageContext'
import { SoundContext } from './soundContext'

type SoundsItem = Extract<Item, { kind: 'sounds' }>

/** sounds 項目。中身はメインが読んで渡す（ヘルプの見本・Web サイトでは中身が無いので、案内だけ出す） */
export function SoundsView({
  item,
  path
}: {
  item: SoundsItem
  path: number[]
}): React.JSX.Element {
  const { pageId, onError } = useContext(PageContext)
  const owner = galleryKey(pageId ?? '', path)
  const listing = useContext(EmbedContext).galleries[owner]
  // ページを移る・項目が消えるときは、この項目で鳴らしている音を止める
  useEffect(
    () => () => {
      if (playerState().owner === owner) stop()
    },
    [owner]
  )
  if (pageId === undefined || !listing) {
    return <div className="item-gallery-note">{t().ui.soundsPreview(item.path)}</div>
  }
  if (listing.missing) return <div className="item-error">{t().load.galleryMissing(item.path)}</div>
  const open = async (file: string): Promise<void> => {
    const result = await window.launcher.galleryOpen(pageId, path, file)
    if (result.error) onError(`■ ${file || item.path}: ${result.error}`)
  }
  return <Sounds item={item} listing={listing} owner={owner} onOpen={open} />
}

interface RowProps {
  listing: GalleryListing
  owner: string
  onOpen(file: string): void
}

function Sounds({
  item,
  listing,
  owner,
  onOpen
}: {
  item: SoundsItem
  listing: GalleryListing
  owner: string
  onOpen(file: string): void
}): React.JSX.Element {
  // 開け閉めを変えた見出し（dir → 開いているか）。変えていなければ expanded で決める
  const [toggled, setToggled] = useState<Record<string, boolean>>({})
  const total = listing.sections.reduce((n, s) => n + s.files.length, 0)
  const name = folderName(item.path)
  const rowProps: RowProps = { listing, owner, onOpen }
  // 外側でページの中の幅（width・既定は1行を占める）を決め、内側の枠は中身に合う幅までにする
  return (
    <div className="item-sounds-slot" style={widthStyle(item.width)}>
      <div className="item-sounds">
        <div className="sounds-header">
          <button
            type="button"
            className="sounds-title"
            data-tooltip={t().ui.galleryOpenFolder}
            onClick={() => onOpen('')}
          >
            <Icon name="folder-open" size={14} />
            <span>{name}</span>
          </button>
          <span className="sounds-total">{t().ui.fileCount(total)}</span>
          <SoundControls />
        </div>
        {total === 0 ? (
          <div className="sounds-empty">{t().ui.galleryEmpty}</div>
        ) : (
          <div className="sounds-list">
            {listing.sections.map((section) => (
              <Section
                key={section.dir}
                section={section}
                open={toggled[section.dir] ?? item.expanded}
                onToggle={(open) => setToggled((prev) => ({ ...prev, [section.dir]: open }))}
                {...rowProps}
              />
            ))}
          </div>
        )}
        {listing.truncated && <div className="sounds-empty">{t().ui.galleryTruncated}</div>}
      </div>
    </div>
  )
}

/**
 * 1フォルダ分。サブフォルダはパス（bgm / battle）の見出しを付け、押すと開け閉めする。
 * 直下のファイルは見出しなしで先頭に並ぶ（listGallery の sections の先頭）
 */
function Section({
  section,
  open,
  onToggle,
  ...rowProps
}: RowProps & {
  section: GallerySection
  open: boolean
  onToggle(open: boolean): void
}): React.JSX.Element | null {
  if (section.files.length === 0) return null
  const parts = section.dir.split('/')
  return (
    <section className="sounds-section">
      {section.dir && (
        <button
          type="button"
          className="sounds-heading"
          aria-expanded={open}
          onClick={() => onToggle(!open)}
        >
          <Icon name={open ? 'chevron-down' : 'chevron-right'} size={14} />
          <span className="sounds-path">
            {parts.map((part, i) => (
              <span key={i}>
                {i > 0 && <span className="sounds-sep">/</span>}
                {part}
              </span>
            ))}
          </span>
          <span className="sounds-count">{section.files.length}</span>
        </button>
      )}
      {(open || !section.dir) &&
        section.files.map((file) => <SoundRow key={file.path} file={file} {...rowProps} />)}
    </section>
  )
}

/** 音量・ループ・再生速度。値は sounds 項目で共用し、どれかで変えると全部に効く */
function SoundControls(): React.JSX.Element {
  const { sound, onChange } = useContext(SoundContext)
  // 消音を戻すときの音量
  const [restore, setRestore] = useState(1)
  const percent = Math.round(sound.volume * 100)
  const muted = sound.volume === 0
  const toggleMute = (): void => {
    if (muted) onChange({ ...sound, volume: restore })
    else {
      setRestore(sound.volume)
      onChange({ ...sound, volume: 0 })
    }
  }
  return (
    <div className="sounds-controls">
      <button
        type="button"
        className="sounds-icon-button"
        aria-label={t().ui.soundsMute}
        data-tooltip={t().ui.soundsMute}
        onClick={toggleMute}
      >
        <Icon name={muted ? 'volume-x' : percent < 50 ? 'volume-1' : 'volume-2'} size={16} />
      </button>
      <input
        type="range"
        className="sounds-volume"
        min={0}
        max={100}
        value={percent}
        style={{ '--fill': `${percent}%` } as CSSProperties}
        aria-label={t().ui.soundsVolume}
        data-tooltip={`${t().ui.soundsVolume}: ${percent}%`}
        onChange={(e) => onChange({ ...sound, volume: Number(e.currentTarget.value) / 100 })}
      />
      <RateMenu rate={sound.rate} onChange={(rate) => onChange({ ...sound, rate })} />
      <button
        type="button"
        className={`sounds-icon-button${sound.loop ? ' on' : ''}`}
        aria-pressed={sound.loop}
        aria-label={t().ui.soundsLoop}
        data-tooltip={t().ui.soundsLoop}
        onClick={() => onChange({ ...sound, loop: !sound.loop })}
      >
        <Icon name="repeat" size={16} />
      </button>
    </div>
  )
}

/** el が見えている範囲（いちばん近いスクロールする親の枠。無ければ窓） */
function visibleArea(el: HTMLElement): { top: number; bottom: number } {
  for (let p = el.parentElement; p; p = p.parentElement) {
    if (/(auto|scroll)/.test(getComputedStyle(p).overflowY)) return p.getBoundingClientRect()
  }
  return { top: 0, bottom: window.innerHeight }
}

/** 1.0×・0.75× のように、小数点以下を1桁は出す */
const rateLabel = (rate: number): string => `${Number.isInteger(rate) ? rate.toFixed(1) : rate}×`

/** 再生速度。いまの速度（1×）を出し、押すと速度の一覧を出す */
function RateMenu({
  rate,
  onChange
}: {
  rate: number
  onChange(rate: number): void
}): React.JSX.Element {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useDismiss(
    open,
    ref,
    useCallback(() => setOpen(false), [])
  )
  // 見えている範囲（スクロールする親。無ければ窓）の下に入りきらないときは、ボタンの上に開く。
  // 描いた直後に測るので、ちらつかない
  const list = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const el = list.current
    if (!open || !el) return
    const view = visibleArea(el)
    const below = el.getBoundingClientRect().bottom > view.bottom
    const roomAbove = ref.current!.getBoundingClientRect().top - view.top > el.offsetHeight
    el.classList.toggle('up', below && roomAbove)
  }, [open])
  const title = `${t().ui.soundsRate}: ${rateLabel(rate)}`
  return (
    <div className="sounds-rate" ref={ref}>
      <button
        type="button"
        className={`sounds-rate-button${rate !== 1 ? ' on' : ''}`}
        aria-label={title}
        aria-haspopup="menu"
        aria-expanded={open}
        data-tooltip={open ? undefined : title}
        onClick={() => setOpen(!open)}
      >
        {rateLabel(rate)}
      </button>
      {open && (
        <div ref={list} className="menu-switch-list" role="menu">
          {SOUND_RATES.map((r) => (
            <button
              key={r}
              type="button"
              role="menuitemradio"
              aria-checked={r === rate}
              onClick={() => {
                setOpen(false)
                if (r !== rate) onChange(r)
              }}
            >
              <span className="menu-switch-check">
                {r === rate && <Icon name="check" size={14} />}
              </span>
              {rateLabel(r)}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

function SoundRow({
  file,
  listing,
  owner,
  onOpen
}: RowProps & { file: GalleryFile }): React.JSX.Element {
  const url = useContext(EmbedContext).fileUrl(listing, file)
  const player = usePlayer()
  const active = player.owner === owner && player.url === url
  const [row, setRow] = useState<HTMLDivElement | null>(null)
  const duration = useDuration(url, file.media === 'audio' ? row : null)

  // 鳴らしていない行でバーを動かした位置（0〜1）。▶ でここから鳴らす。止まったら頭に戻す
  const [cue, setCue] = useState(0)
  const [wasActive, setWasActive] = useState(active)
  if (wasActive !== active) {
    setWasActive(active)
    if (!active) setCue(0)
  }
  if (file.media !== 'audio') {
    return (
      <button
        type="button"
        className="sounds-row sounds-other"
        data-tooltip={t().ui.galleryOpenFile(file.path)}
        onClick={() => onOpen(file.path)}
      >
        <span className="sounds-lead">
          <Icon name="file" size={14} />
          <span className="sounds-name">{file.name}</span>
        </span>
      </button>
    )
  }

  const toggle = (): void =>
    active ? stop() : play(owner, url, cue > 0 && cue < 1 ? cue : undefined)
  const failed = active && player.failed
  const total = active && player.duration > 0 ? player.duration : duration
  const short = total !== undefined && total < SHORT_SOUND
  const progress = active ? (total ? Math.min(player.current / total, 1) : 0) : cue
  const current = active ? player.current : cue * (total ?? 0)
  return (
    <div ref={setRow} className={`sounds-row sounds-file${active ? ' active' : ''}`}>
      <span className="sounds-lead">
        <button type="button" className="sounds-name" title={file.path} onClick={toggle}>
          {file.name}
        </button>
      </span>
      <span className="sounds-time">
        {formatTime(current, short)} / {total !== undefined ? formatTime(total, short) : '-:--'}
      </span>
      {/* ▶ はバーの隣に置く（位置を決めてから押すまでの移動を短くする） */}
      <button
        type="button"
        className="sounds-play"
        aria-label={active ? t().ui.soundsStop : t().ui.soundsPlay}
        onClick={toggle}
      >
        <Icon name={active ? 'square' : 'play'} size={12} />
      </button>
      {failed ? (
        <span className="sounds-failed">
          <Icon name="circle-exclamation-point" size={14} />
          {t().ui.soundsCannotPlay}
        </span>
      ) : (
        <SeekBar
          progress={progress}
          onSeek={(ratio) => (active ? seekRatio(ratio) : setCue(ratio))}
        />
      )}
    </div>
  )
}

/**
 * 聞く位置のバー。どの行にもいつも出す。押す・つまんで動かすと位置だけを変える（鳴らし始めはしない）。
 * ← → で 5% ずつ動かす
 */
function SeekBar({
  progress,
  onSeek
}: {
  progress: number
  onSeek(ratio: number): void
}): React.JSX.Element {
  const ref = useRef<HTMLDivElement>(null)
  const ratioAt = (clientX: number): number => {
    const rect = ref.current!.getBoundingClientRect()
    return Math.min(Math.max((clientX - rect.left) / rect.width, 0), 1)
  }
  return (
    <div
      ref={ref}
      className="sounds-seek"
      role="slider"
      tabIndex={0}
      aria-label={t().ui.soundsSeek}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(progress * 100)}
      style={{ '--progress': `${progress * 100}%` } as CSSProperties}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId)
        onSeek(ratioAt(e.clientX))
      }}
      onPointerMove={(e) => {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) onSeek(ratioAt(e.clientX))
      }}
      onKeyDown={(e) => {
        const step = e.key === 'ArrowRight' ? 0.05 : e.key === 'ArrowLeft' ? -0.05 : 0
        if (!step) return
        e.preventDefault()
        onSeek(Math.min(Math.max(progress + step, 0), 1))
      }}
    >
      <span className="sounds-seek-track">
        <span className="sounds-seek-fill" />
      </span>
    </div>
  )
}

/** 行（el）が画面に入ったら長さを読む（全部のファイルを先に読まない） */
function useDuration(url: string, el: HTMLElement | null): number | undefined {
  const [value, setValue] = useState<{ url: string; seconds: number | undefined }>()
  useEffect(() => {
    if (!el) return
    let alive = true
    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting)) return
      observer.disconnect()
      void readDuration(url).then((seconds) => {
        if (alive) setValue({ url, seconds })
      })
    })
    observer.observe(el)
    return () => {
      alive = false
      observer.disconnect()
    }
  }, [url, el])
  return value?.url === url ? value.seconds : undefined
}
