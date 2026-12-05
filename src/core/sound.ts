// sounds 項目で共用する音量・ループ・再生速度。記憶はせず、ウィンドウを開いている間だけ持つ

export interface SoundSettings {
  /** 0〜1 */
  volume: number
  loop: boolean
  /** 再生速度（SOUND_RATES のどれか。1 が標準） */
  rate: number
}

/** 選べる再生速度 */
export const SOUND_RATES = [0.5, 0.75, 1, 1.25, 1.5, 2] as const

export const DEFAULT_SOUND: SoundSettings = { volume: 1, loop: false, rate: 1 }
