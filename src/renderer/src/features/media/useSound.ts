import { useEffect, useState } from 'react'
import { DEFAULT_SOUND } from '../../../../core/media/sound'
import type { SoundSettings } from '../../../../core/media/sound'
import { configure } from './soundPlayer'

/**
 * sounds 項目で共用する音量・ループ・再生速度。記憶はせず、ウィンドウを開いている間だけ持つ
 * （開き直すと既定に戻る）。変えたら鳴らしている音にもすぐ効かせる
 */
export function useSound(): [SoundSettings, (s: SoundSettings) => void] {
  const [sound, setSound] = useState(DEFAULT_SOUND)
  useEffect(() => configure(sound), [sound])
  return [sound, setSound]
}
