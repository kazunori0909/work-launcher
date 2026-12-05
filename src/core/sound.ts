// sounds 項目で共用する音量とループ。案件フォルダごとにアプリのユーザーデータへ記憶する（テーマと同じ）

export interface SoundSettings {
  /** 0〜1 */
  volume: number
  loop: boolean
}

export const DEFAULT_SOUND: SoundSettings = { volume: 1, loop: false }

export function parseSound(raw: unknown): SoundSettings | undefined {
  if (typeof raw !== 'object' || raw === null) return undefined
  const { volume, loop } = raw as Record<string, unknown>
  if (typeof volume !== 'number' || !(volume >= 0 && volume <= 1) || typeof loop !== 'boolean') {
    return undefined
  }
  return { volume, loop }
}

/** 記憶した表（案件フォルダ → 設定）。形の合わない値は捨てる */
export type SoundStore = Record<string, SoundSettings>

export function parseSoundStore(raw: unknown): SoundStore | undefined {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return undefined
  return Object.fromEntries(
    Object.entries(raw).flatMap(([key, value]) => {
      const sound = parseSound(value)
      return sound ? [[key, sound]] : []
    })
  )
}
