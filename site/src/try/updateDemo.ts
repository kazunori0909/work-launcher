import pkg from '../../../package.json'
import { LATEST_RELEASE_PAGE } from '../../../src/core/update/update'
import type { UpdateState } from '../../../src/core/update/update'

// 体験ページ（/try/）の Info のアップデートの欄。GitHub には問い合わせず、新しいバージョンがあることにして
// 確かめる → ダウンロード → 終了の確認までを仮に動かす。押したときの説明は TryLauncher.tsx で作る

/** いまのバージョン（アプリと同じく package.json の値） */
export const DEMO_CURRENT = pkg.version

/** 体験ページで「ある」ことにする新しいバージョン（架空。いまのバージョンの次のマイナー） */
export const DEMO_NEXT = ((): string => {
  const [major, minor] = pkg.version.split('.').map(Number)
  return `${major}.${minor + 1}.0`
})()

/** アップデートの欄で押したもの */
export type UpdateDemoEvent =
  { type: 'check' } | { type: 'page' } | { type: 'download' } | { type: 'apply'; open: boolean }

/** 確かめるのにかかる間・ダウンロードの割合を1つ進める間（ミリ秒） */
const CHECK_DELAY = 800
const PROGRESS_DELAY = 200

const wait = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms))

/** window.launcher のアップデートの分（UpdateBar が呼ぶもの）を仮に作る */
export function fakeUpdate(o: {
  setState(state: UpdateState): void
  notify(event: UpdateDemoEvent): void
}): Record<string, (...args: never[]) => Promise<unknown>> {
  let state: UpdateState = { status: 'idle' }
  // アプリと同じく、キャンセルしたあとにもう一度押したときは落とし直さない
  let downloaded = false
  const set = (next: UpdateState): void => {
    state = next
    o.setState(next)
  }

  return {
    async checkUpdate() {
      if (state.status === 'checking') return
      o.notify({ type: 'check' })
      set({ status: 'checking' })
      await wait(CHECK_DELAY)
      set({ status: 'available', version: DEMO_NEXT, page: LATEST_RELEASE_PAGE })
    },
    async openUpdatePage() {
      o.notify({ type: 'page' })
    },
    async downloadUpdate() {
      if (state.status !== 'available') return {}
      const available = state
      // 落としてあれば、すぐに確認を出す（説明はキャンセルしたときの吹き出しで済んでいる）
      if (!downloaded) {
        o.notify({ type: 'download' })
        for (let i = 0; i <= 10; i++) {
          set({ ...available, status: 'downloading', received: i / 10 })
          await wait(PROGRESS_DELAY)
        }
        downloaded = true
        set(available)
      }
      return { ready: true }
    },
    async applyUpdate(open: boolean) {
      o.notify({ type: 'apply', open })
      // アプリなら終了するところ。ここでは、もう一度試せるようにはじめの状態に戻す
      if (open) {
        downloaded = false
        set({ status: 'idle' })
      }
      return {}
    }
  }
}
