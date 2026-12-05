import { createElement } from 'react'
import { createRoot } from 'react-dom/client'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { overlayHost } from './overlay'

/**
 * OK・キャンセルの確認を画面に重ねて出し、OK なら true を返す。
 * 初期のボタンはキャンセル（Enter を押し違えても動かさない）。ブラウザの confirm と OS のダイアログは、
 * 初期のボタンが OK だったり、選ばれているボタンが見えなかったりするので使わない。
 * note は本文の下に添える補足（Web サイトの体験ページが使う）
 */
export function askConfirm(message: string, { note }: { note?: string } = {}): Promise<boolean> {
  const host = overlayHost().appendChild(document.createElement('div'))
  const root = createRoot(host)
  return new Promise((resolve) => {
    const close = (ok: boolean): void => {
      root.unmount()
      host.remove()
      resolve(ok)
    }
    root.render(createElement(ConfirmDialog, { message, note, onClose: close }))
  })
}
