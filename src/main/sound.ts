import { DEFAULT_SOUND, parseSoundStore } from '../core/sound'
import type { SoundSettings } from '../core/sound'
import { readJson, userDataFile, writeJson } from './jsonStore'

// sounds 項目で共用する音量とループ。キーはテーマと同じ案件フォルダ。案件のリポジトリには書かない

const file = (): string => userDataFile('sounds.json')

export function readSound(launcherDir: string | undefined): SoundSettings {
  return (launcherDir && readJson(file(), parseSoundStore, {})[launcherDir]) || DEFAULT_SOUND
}

/** 書けなくても、開いている間はその値で鳴らす */
export function saveSound(launcherDir: string, sound: SoundSettings): void {
  try {
    writeJson(file(), { ...readJson(file(), parseSoundStore, {}), [launcherDir]: sound })
  } catch {
    // 記憶できなくても画面の値は効かせる
  }
}
