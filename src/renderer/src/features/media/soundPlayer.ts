// sounds 項目の再生。ウィンドウで1つの Audio を共用し、別の音を鳴らすと前の音は止まる
import { useSyncExternalStore } from 'react'
import { DEFAULT_SOUND } from '../../../../core/media/sound'
import type { SoundSettings } from '../../../../core/media/sound'

export interface PlayerState {
  /** 鳴らしている sounds 項目（galleryKey）。止まっていれば無い */
  owner?: string
  url?: string
  /** 経過時間と長さ（秒） */
  current: number
  duration: number
  /** 鳴らせなかった（形式に対応していない・読めない） */
  failed: boolean
}

const STOPPED: PlayerState = { current: 0, duration: 0, failed: false }

let state: PlayerState = STOPPED
let audio: HTMLAudioElement | undefined
let settings: SoundSettings = DEFAULT_SOUND
/** 長さが分かる前に指定された位置（0〜1）。メタデータを読んだら移る */
let pendingRatio: number | undefined
const listeners = new Set<() => void>()

/** replace なら置き換える（止めたときに owner・url を残さない） */
function update(next: Partial<PlayerState>, replace = false): void {
  state = replace ? { ...STOPPED, ...next } : { ...state, ...next }
  for (const listener of listeners) listener()
}

const finite = (n: number): number => (Number.isFinite(n) ? n : 0)

function element(): HTMLAudioElement {
  if (audio) return audio
  const a = (audio = new Audio())
  a.addEventListener('timeupdate', () => update({ current: a.currentTime }))
  a.addEventListener('durationchange', () => update({ duration: finite(a.duration) }))
  a.addEventListener('loadedmetadata', () => {
    if (pendingRatio !== undefined && Number.isFinite(a.duration)) {
      a.currentTime = pendingRatio * a.duration
      update({ current: a.currentTime })
    }
    pendingRatio = undefined
  })
  // loop のときは Audio が自分で頭に戻すので、ended は来ない
  a.addEventListener('ended', () => stop())
  a.addEventListener('error', () => {
    if (state.url) update({ failed: true })
  })
  return a
}

/** url を鳴らす。ratio（0〜1）を渡すと、その位置から鳴らす */
export function play(owner: string, url: string, ratio?: number): void {
  const a = element()
  a.volume = settings.volume
  a.loop = settings.loop
  if (state.url !== url) {
    pendingRatio = ratio
    a.src = url
    // src を変えると playbackRate は defaultPlaybackRate に戻るので、両方に入れる
    applyRate(a)
    update({ owner, url, current: 0, duration: 0, failed: false }, true)
  } else if (ratio !== undefined) {
    seekRatio(ratio)
  }
  a.play().catch(() => update({ failed: true }))
}

export function stop(): void {
  pendingRatio = undefined
  if (audio) {
    audio.pause()
    audio.removeAttribute('src')
    audio.load()
  }
  update(STOPPED, true)
}

/** 鳴らしている音の位置を、長さに対する割合（0〜1）で変える。長さが分かる前なら、分かったときに移る */
export function seekRatio(ratio: number): void {
  if (!audio || !state.url) return
  if (state.duration <= 0) {
    pendingRatio = ratio
    return
  }
  audio.currentTime = ratio * state.duration
  update({ current: audio.currentTime })
}

/** 音量・ループ・速度（sounds 項目で共用）を、鳴らしている音にもすぐ効かせる */
export function configure(next: SoundSettings): void {
  settings = next
  if (audio) {
    audio.volume = next.volume
    audio.loop = next.loop
    applyRate(audio)
  }
}

export function usePlayer(): PlayerState {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    () => state
  )
}

export const playerState = (): PlayerState => state

// 長さ（秒）は、行が画面に入ったときにメタデータだけを読んで出す。同時に読むのは少しずつにする
const durations = new Map<string, number | undefined>()
const waiting: Array<() => void> = []
let reading = 0
const MAX_READING = 3
const READ_TIMEOUT = 10_000

function next(): void {
  while (reading < MAX_READING && waiting.length > 0) {
    reading++
    waiting.shift()!()
  }
}

/** url の長さ。読めなければ undefined（一度読んだものは覚えておく） */
export function readDuration(url: string): Promise<number | undefined> {
  if (durations.has(url)) return Promise.resolve(durations.get(url))
  return new Promise((resolve) => {
    waiting.push(() => {
      const a = new Audio()
      a.preload = 'metadata'
      const done = (value: number | undefined): void => {
        clearTimeout(timer)
        a.removeAttribute('src')
        a.load()
        durations.set(url, value)
        reading--
        resolve(value)
        next()
      }
      const timer = setTimeout(() => done(undefined), READ_TIMEOUT)
      a.addEventListener('loadedmetadata', () =>
        done(Number.isFinite(a.duration) ? a.duration : undefined)
      )
      a.addEventListener('error', () => done(undefined))
      a.src = url
    })
    next()
  })
}

/**
 * 秒を 1:05・1:02:03 の形にする。tenths なら 0:00.7 のように 0.1 秒まで出す
 * （効果音のような短い音が、どれも 0:00 にならないように）
 */
export function formatTime(seconds: number, tenths = false): string {
  const s = Math.floor(seconds)
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const ss = String(s % 60).padStart(2, '0')
  const tail = tenths ? `.${Math.floor((seconds - s) * 10)}` : ''
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${ss}${tail}` : `${m}:${ss}${tail}`
}

/** 長さがこれより短い音は、0.1 秒まで出す */
export const SHORT_SOUND = 10

/** 再生速度。音の高さは変えない（preservesPitch は既定で true） */
function applyRate(a: HTMLAudioElement): void {
  a.defaultPlaybackRate = settings.rate
  a.playbackRate = settings.rate
}
