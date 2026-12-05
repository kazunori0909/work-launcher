import { useCallback, useEffect, useState } from 'react'
import { DEFAULT_SOUND } from '../../../core/sound'
import type { SoundSettings } from '../../../core/sound'
import type { ProjectView } from '../../../core/types'
import { configure } from '../lib/soundPlayer'

/**
 * sounds 項目で共用する音量とループ。メインが読んだ値（view.sound）から始め、変えたら再生に効かせてメインに記憶させる
 */
export function useSound(
  view: ProjectView | undefined
): [SoundSettings, (s: SoundSettings) => void] {
  const dir = view?.launcherDir
  // 変えた値は案件フォルダと組にする（別の案件を開いたら、メインが読んだその案件の値を使う）
  const [chosen, setChosen] = useState<{ dir: string; sound: SoundSettings }>()
  const sound = dir && chosen?.dir === dir ? chosen.sound : (view?.sound ?? DEFAULT_SOUND)
  useEffect(() => configure(sound), [sound])
  const change = useCallback(
    (next: SoundSettings): void => {
      if (dir) setChosen({ dir, sound: next })
      void window.launcher.setSound(next)
    },
    [dir]
  )
  return [sound, change]
}
