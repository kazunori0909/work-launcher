import { useState } from 'react'
import type { CSSProperties } from 'react'
import { t } from '../../../core/i18n'
import { resolveAsset } from '../../../core/markdown'
import type { Item } from '../../../core/types'
import { Lightbox } from './Lightbox'

type ImageItem = Extract<Item, { kind: 'image' }>

/**
 * 画像の項目。width の % はページの幅に対する割合で、項目の間の隙間の分を引く
 * （50% を2つ並べると1行に収まる）。zoom なら押すとウィンドウの中で拡大する
 */
export function ImageView({ item }: { item: ImageItem }): React.JSX.Element {
  const src = resolveAsset(item.path, '')
  // 読めなかった src。パスが変われば（設定の読み直し）また読みにいく
  const [failedSrc, setFailedSrc] = useState<string>()
  const [zoomed, setZoomed] = useState(false)

  if (failedSrc === src) return <div className="item-error">{t().ui.imageMissing(item.path)}</div>
  const img = <img src={src} alt={item.label ?? ''} onError={() => setFailedSrc(src)} />
  const style = widthStyle(item.width)
  const tooltip = item.tooltip ?? (item.zoom ? t().ui.imageZoom : undefined)
  return (
    <>
      {item.zoom ? (
        <button
          type="button"
          className="item-image zoomable"
          style={style}
          data-tooltip={tooltip}
          onClick={() => setZoomed(true)}
        >
          {img}
        </button>
      ) : (
        <div className="item-image" style={style} data-tooltip={tooltip}>
          {img}
        </div>
      )}
      {zoomed && (
        <Lightbox
          items={[{ src, alt: item.label ?? '', media: 'image' }]}
          onClose={() => setZoomed(false)}
        />
      )}
    </>
  )
}

function widthStyle(width: string | undefined): CSSProperties | undefined {
  if (width === undefined) return undefined
  if (!width.endsWith('%')) return { width }
  return { '--image-percent': parseFloat(width) } as CSSProperties
}
