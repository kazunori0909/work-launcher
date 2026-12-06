import { useContext, useState } from 'react'
import { t } from '../../../../core/i18n'
import { imageFileUrl, resolveAsset } from '../../../../core/embed/links'
import type { Item } from '../../../../core/page/types'
import { EmbedContext } from '../embed/embedContext'
import { widthStyle } from './itemWidth'
import { Lightbox } from './Lightbox'

type ImageItem = Extract<Item, { kind: 'image' }>

/**
 * 画像の項目。width の % はページの幅に対する割合で、項目の間の隙間の分を引く
 * （50% を2つ並べると1行に収まる）。zoom なら押すとウィンドウの中で拡大する。
 * ファイルの場所はメインが決めて渡す（無いとき＝URL・ヘルプの見本は md の画像と同じに解く）
 */
export function ImageView({ item }: { item: ImageItem }): React.JSX.Element {
  const image = useContext(EmbedContext).images[item.path]
  const src = image ? imageFileUrl(image.id, image.mtime) : resolveAsset(item.path, '')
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
