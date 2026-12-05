import { createElement } from 'react'
import { createRoot } from 'react-dom/client'
import { ConfirmDialog } from '../components/ConfirmDialog'

/**
 * OK・キャンセルの確認を画面に重ねて出し、OK なら true を返す。
 * 初期のボタンはキャンセル（Enter を押し違えても動かさない）。ブラウザの confirm と OS のダイアログは、
 * 初期のボタンが OK だったり、選ばれているボタンが見えなかったりするので使わない。
 * note は本文の下に添える補足、parent は重ねる先（既定は画面全体）。どちらも Web サイトの体験ページが使う
 */
export function askConfirm(
  message: string,
  { note, parent = document.body }: { note?: string; parent?: Element } = {}
): Promise<boolean> {
  const host = parent.appendChild(document.createElement('div'))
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
