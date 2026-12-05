import { createContext } from 'react'
import { DEFAULT_SOUND } from '../../../../core/media/sound'
import type { SoundSettings } from '../../../../core/media/sound'

/** sounds 項目で共用する音量・ループ・再生速度（App の useSound） */
export interface SoundContextValue {
  sound: SoundSettings
  onChange(sound: SoundSettings): void
}

export const SoundContext = createContext<SoundContextValue>({
  sound: DEFAULT_SOUND,
  onChange: () => {}
})
