import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { t } from '../../../../core/i18n'
import { Icon } from '../../shared/ui/Icon'
import { overlayHost } from '../../shared/overlay'

export interface LightboxMedia {
  src: string
  alt: string
  media: 'image' | 'video'
}

/**
 * ウィンドウの中に画像・動画を大きく出す。閉じるボタン・Esc・背景か画像を押すと閉じる。
 * 2つ以上あれば ← → とボタンで前後に送る（端まで行くと反対の端に戻る）
 */
export function Lightbox({
  items,
  start = 0,
  onClose
}: {
  items: LightboxMedia[]
  start?: number
  onClose(): void
}): React.JSX.Element | null {
  const [index, setIndex] = useState(start)
  const count = items.length
  const move = (step: number): void => setIndex((i) => (i + step + count) % count)

  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') onClose()
      else if (count > 1 && e.key === 'ArrowLeft') setIndex((i) => (i - 1 + count) % count)
      else if (count > 1 && e.key === 'ArrowRight') setIndex((i) => (i + 1) % count)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose, count])

  const current = items[Math.min(index, count - 1)]
  if (!current) return null
  const stop = (e: React.MouseEvent): void => e.stopPropagation()
  return createPortal(
    <div className="lightbox" role="dialog" aria-modal="true" onClick={onClose}>
      {current.media === 'video' ? (
        // 操作バーを押しても閉じないよう、動画の上のクリックは止める
        <video key={current.src} src={current.src} controls autoPlay onClick={stop} />
      ) : (
        <img key={current.src} src={current.src} alt={current.alt} />
      )}
      {count > 1 && (
        <>
          <button
            type="button"
            className="lightbox-nav prev"
            aria-label={t().ui.galleryPrev}
            data-tooltip={t().ui.galleryPrev}
            onClick={(e) => {
              stop(e)
              move(-1)
            }}
          >
            <Icon name="chevron-left" size={24} />
          </button>
          <button
            type="button"
            className="lightbox-nav next"
            aria-label={t().ui.galleryNext}
            data-tooltip={t().ui.galleryNext}
            onClick={(e) => {
              stop(e)
              move(1)
            }}
          >
            <Icon name="chevron-right" size={24} />
          </button>
          <div className="lightbox-caption">
            {t().ui.galleryPosition(current.alt, index + 1, count)}
          </div>
        </>
      )}
      <button
        type="button"
        className="lightbox-close"
        aria-label={t().ui.imageClose}
        data-tooltip={t().ui.imageClose}
        onClick={onClose}
      >
        <Icon name="x" size={20} />
      </button>
    </div>,
    overlayHost()
  )
}
