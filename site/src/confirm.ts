import { getLang } from '../../src/core/i18n'
import { askConfirm as appConfirm } from '../../src/renderer/src/lib/confirm'
import { SITE } from './i18n'

// アプリの src/renderer/src/lib/confirm.ts の代わり（astro.config.mjs で差し替える）。
// 体験ページでは何も実行しないので、どの確認にも同じ注意書きを添える。
// 重ねる先はランチャーの画面（.s-try-window）にし、チャットまで暗くしない

export const askConfirm = (message: string): Promise<boolean> =>
  appConfirm(message, {
    note: SITE[getLang()].try.confirmNote,
    parent: document.querySelector('.s-try-window') ?? document.body
  })
