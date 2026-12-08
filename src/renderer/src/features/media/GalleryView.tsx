import { useContext, useState } from 'react'
import type { CSSProperties } from 'react'
import { galleryKey, viewableFiles } from '../../../../core/media/gallery'
import { folderName } from '../../../../core/shared/paths'
import { formatBytes, formatDateTime } from '../../../../core/shared/format'
import { t } from '../../../../core/i18n'
import type { GalleryFile, GalleryListing } from '../../../../core/media/types'
import type { Item } from '../../../../core/page/types'
import { EmbedContext } from '../embed/embedContext'
import { Icon } from '../../shared/ui/Icon'
import { Lightbox } from './Lightbox'
import { PageContext } from '../page/pageContext'

type GalleryItem = Extract<Item, { kind: 'gallery' }>

/** gallery 項目。中身はメインが読んで渡す（ヘルプの見本・Web サイトでは中身が無いので、案内だけ出す） */
export function GalleryView({
  item,
  path
}: {
  item: GalleryItem
  path: number[]
}): React.JSX.Element {
  const { pageId, onError } = useContext(PageContext)
  const { galleries, fileUrl, thumbUrl } = useContext(EmbedContext)
  const listing = galleries[galleryKey(pageId ?? '', path)]
  if (pageId === undefined || !listing) {
    return <div className="item-gallery-note">{t().ui.galleryPreview(item.path)}</div>
  }
  if (listing.missing) return <div className="item-error">{t().load.galleryMissing(item.path)}</div>
  const open = async (file: string): Promise<void> => {
    const result = await window.launcher.galleryOpen(pageId, path, file)
    if (result.error) onError(`■ ${file || item.path}: ${result.error}`)
  }
  return (
    <Gallery
      item={item}
      listing={listing}
      src={(f) => fileUrl(listing, f)}
      thumb={thumbUrl && ((f, size) => thumbUrl(listing, f, size))}
      onOpen={open}
    />
  )
}

/** list の行のサムネイルの1辺（px。gallery.css の .gallery-row .gallery-thumb と揃える） */
const ROW_THUMB = 40

function Gallery({
  item,
  listing,
  src,
  thumb,
  onOpen
}: {
  item: GalleryItem
  listing: GalleryListing
  src(file: GalleryFile): string
  /** 画像・動画でないファイルの OS のサムネイルの URL（size は1辺の画素）。無ければアイコン */
  thumb?(file: GalleryFile, size: number): string
  onOpen(file: string): void
}): React.JSX.Element {
  const [zoomed, setZoomed] = useState<number>()
  const list = item.layout === 'list'
  // 画面の画素で頼む（高解像度の画面でぼやけないように）
  const thumbPx = (list ? ROW_THUMB : item.size) * window.devicePixelRatio
  const osThumb = (f: GalleryFile): string | undefined =>
    thumb && !isViewable(f) ? thumb(f, thumbPx) : undefined
  const viewable = viewableFiles(listing)
  const style = {
    '--gallery-size': `${item.size}px`,
    '--gallery-aspect': item.aspect
  } as CSSProperties
  const total = listing.sections.reduce((n, s) => n + s.files.length, 0)

  return (
    <div className={`item-gallery ${item.layout}`} style={style}>
      {/* 見出し（フォルダ名・件数）。押すとフォルダを開く（sounds の上の帯と同じ） */}
      <div className="gallery-header">
        <button
          type="button"
          className="gallery-title"
          data-tooltip={t().ui.galleryOpenFolder}
          onClick={() => onOpen('')}
        >
          <Icon name="folder-open" size={14} />
          <span>{folderName(item.path)}</span>
        </button>
        <span className="gallery-total">{t().ui.fileCount(total)}</span>
      </div>
      {total === 0 && <div className="item-gallery-note">{t().ui.galleryEmpty}</div>}
      {listing.sections.map(
        (section) =>
          section.files.length > 0 && (
            <section key={section.dir} className="gallery-section">
              {item.subfolders && section.dir && (
                <div className="gallery-heading">
                  <Icon name="folder" />
                  {section.dir}
                </div>
              )}
              <div className={list ? 'gallery-rows' : 'gallery-tiles'}>
                {section.files.map((f) => {
                  const onClick = (): void =>
                    !isViewable(f)
                      ? onOpen(f.path)
                      : setZoomed(viewable.findIndex((v) => v.path === f.path))
                  return list ? (
                    <Row key={f.path} file={f} src={src(f)} thumb={osThumb(f)} onClick={onClick} />
                  ) : (
                    <Tile
                      key={f.path}
                      file={f}
                      src={src(f)}
                      thumb={osThumb(f)}
                      caption={item.caption}
                      justified={item.layout === 'justified'}
                      onClick={onClick}
                    />
                  )
                })}
              </div>
            </section>
          )
      )}
      {listing.truncated && <div className="item-gallery-note">{t().ui.galleryTruncated}</div>}
      {zoomed !== undefined && (
        <Lightbox
          items={viewable.map((f) => ({ src: src(f), alt: f.name, media: f.media as 'image' }))}
          start={zoomed}
          onClose={() => setZoomed(undefined)}
        />
      )}
    </div>
  )
}

/** justified で縦横比が分からないものの比率（動画は読み込むまで、そのほかのファイルはずっと） */
const FALLBACK_RATIO = { image: 4 / 3, video: 16 / 9, audio: 1, other: 1 }

/** 拡大表示できるか（画像と動画）。音声などは OS の既定のアプリで開く */
const isViewable = (f: GalleryFile): boolean => f.media === 'image' || f.media === 'video'

/**
 * justified のタイルの幅。行の高さ（--gallery-size）に縦横比を掛けた幅を基準にし、
 * 余った幅は縦横比に応じて分ける（どの行もほぼ同じ高さで、横幅いっぱいになる）
 */
function justifiedStyle(ratio: number): CSSProperties {
  return {
    flexGrow: ratio,
    flexBasis: `calc(var(--gallery-size) * ${ratio})`,
    '--tile-ratio': ratio
  } as CSSProperties
}

/** list の1行。小さいサムネイル・名前・種類（拡張子）・大きさ・更新日時 */
function Row({
  file,
  src,
  thumb,
  onClick
}: {
  file: GalleryFile
  src: string
  thumb?: string
  onClick(): void
}): React.JSX.Element {
  const dot = file.name.lastIndexOf('.')
  return (
    <button
      type="button"
      className={`gallery-row ${isViewable(file) ? file.media : 'other'}`}
      data-tooltip={isViewable(file) ? undefined : t().ui.galleryOpenFile(file.path)}
      onClick={onClick}
    >
      <Thumb file={file} src={src} thumb={thumb} iconSize={18} />
      <span className="gallery-row-name">{file.name}</span>
      <span className="gallery-row-type">
        {dot > 0 ? file.name.slice(dot + 1).toUpperCase() : ''}
      </span>
      <span className="gallery-row-bytes">
        {file.bytes !== undefined ? formatBytes(file.bytes) : ''}
      </span>
      <span className="gallery-row-date">{file.mtime ? formatDateTime(file.mtime) : ''}</span>
    </button>
  )
}

function Tile({
  file,
  src,
  thumb,
  caption,
  justified,
  onClick
}: {
  file: GalleryFile
  src: string
  thumb?: string
  caption: boolean
  justified: boolean
  onClick(): void
}): React.JSX.Element {
  const [failed, setFailed] = useState(false)
  // メインで大きさを読めなかった画像と動画は、読み込んだときに測る
  const [measured, setMeasured] = useState<number>()
  const known = file.width && file.height ? file.width / file.height : undefined
  const ratio = known ?? measured ?? FALLBACK_RATIO[file.media]
  const measure = (w: number, h: number): void => {
    if (justified && !known && w > 0 && h > 0) setMeasured(w / h)
  }
  const tooltip = isViewable(file) ? file.path : t().ui.galleryOpenFile(file.path)
  return (
    <button
      type="button"
      className={`gallery-tile ${isViewable(file) ? file.media : 'other'}`}
      style={justified ? justifiedStyle(failed ? 1 : ratio) : undefined}
      data-tooltip={caption ? undefined : tooltip}
      onClick={onClick}
    >
      <Thumb
        file={file}
        src={src}
        thumb={thumb}
        iconSize={32}
        onFailed={() => setFailed(true)}
        onSize={measure}
      />
      {caption && <span className="gallery-caption">{file.name}</span>}
    </button>
  )
}

/**
 * タイルと list の行のサムネイル。画像・動画でないものは OS のサムネイル（thumb）を出す。
 * thumb が無いもの、読めなかったものはアイコンにする
 */
function Thumb({
  file,
  src,
  thumb,
  iconSize,
  onFailed,
  onSize
}: {
  file: GalleryFile
  src: string
  thumb?: string
  iconSize: number
  onFailed?(): void
  onSize?(width: number, height: number): void
}): React.JSX.Element {
  const [failed, setFailed] = useState(false)
  const fail = (): void => {
    setFailed(true)
    onFailed?.()
  }
  return (
    <span className="gallery-thumb">
      {!isViewable(file) ? (
        thumb && !failed ? (
          // OS のサムネイルは頼んだ大きさの正方形で、余りは透明（縦横比は分からないので測らない）
          <img
            className="gallery-os-thumb"
            src={thumb}
            alt={file.name}
            loading="lazy"
            onError={fail}
          />
        ) : (
          <Icon name="file" size={iconSize} />
        )
      ) : failed ? (
        <Icon name="image-off" size={iconSize} />
      ) : file.media === 'video' ? (
        <>
          {/* #t で最初のコマを出す。読み込みは中身の情報だけにする */}
          <video
            src={`${src}#t=0.1`}
            preload="metadata"
            muted
            onLoadedMetadata={(e) =>
              onSize?.(e.currentTarget.videoWidth, e.currentTarget.videoHeight)
            }
            onError={fail}
          />
          <span className="gallery-play">
            <Icon name="play" size={Math.round(iconSize * 0.6)} />
          </span>
        </>
      ) : (
        <img
          src={src}
          alt={file.name}
          loading="lazy"
          onLoad={(e) => onSize?.(e.currentTarget.naturalWidth, e.currentTarget.naturalHeight)}
          onError={fail}
        />
      )}
    </span>
  )
}
