import type { CSSProperties } from 'react'

/**
 * image・sounds の width を style にする。% はページの幅に対する割合で、項目の間の隙間の分を
 * CSS（items.css の --item-percent）で引く（50% を2つ並べると1行に収まる）
 */
export function widthStyle(width: string | undefined): CSSProperties | undefined {
  if (width === undefined) return undefined
  if (!width.endsWith('%')) return { width }
  return { '--item-percent': parseFloat(width) } as CSSProperties
}
