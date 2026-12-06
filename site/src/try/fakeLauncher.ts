// 体験ページの仮の window.launcher と、仮の実行（何も実行せず、出力を1行ずつ流す）

import type { RunEvent } from '../../../src/core/ipc/contract'
import { demoInfo } from './demo'

/** コンソールに出力を1行ずつ流す間（既定） */
export const LINE_DELAY = 350

/**
 * window.launcher を仮のものにする。InfoPage は描いた直後に getInfo を、useConsole は onRunEvent を呼ぶので、
 * 描く前に差し替える
 */
let currentPlatform = 'win32'
/** installFakeLauncher で覚えた OS（描いたあとに呼ばれる仮の関数が読む） */
export const fakePlatform = (): string => currentPlatform

const runListeners = new Set<(event: RunEvent) => void>()
export function installFakeLauncher(platform: string, extra: Record<string, unknown>): void {
  currentPlatform = platform
  if (typeof window === 'undefined') return
  Object.assign(window, {
    launcher: {
      ...extra,
      getInfo: () =>
        new Promise((resolve) => setTimeout(() => resolve(demoInfo(currentPlatform)), 400)),
      onRunEvent: (listener: (event: RunEvent) => void) => {
        runListeners.add(listener)
        return () => runListeners.delete(listener)
      }
    }
  })
}
const emitRun = (event: RunEvent): void => runListeners.forEach((l) => l(event))

/** 仮の実行。出力を1行ずつ流してから終わる（実行ごとのタイマーは止めるときに消す） */
let nextRunId = 1
const runTimers = new Map<number, number[]>()

/** 仮の実行を始めて runId を返す。onExit は終わったときに（知らせる前に）呼ぶ */
export function fakeRun(
  start: Omit<Extract<RunEvent, { type: 'start' }>, 'type' | 'runId'>,
  lines: string[],
  code: number,
  delay = LINE_DELAY,
  onExit?: () => void
): number {
  const runId = nextRunId++
  const { label } = start
  emitRun({ type: 'start', runId, ...start })
  const timers = lines.map((line, i) =>
    window.setTimeout(
      () => emitRun({ type: 'output', runId, stream: 'stdout', lines: [line] }),
      delay * (i + 1)
    )
  )
  timers.push(
    window.setTimeout(
      () => {
        runTimers.delete(runId)
        onExit?.()
        emitRun({ type: 'exit', runId, label, code, signal: null })
      },
      delay * (lines.length + 1)
    )
  )
  runTimers.set(runId, timers)
  return runId
}

export function stopFakeRun(runId: number, label: string): void {
  runTimers.get(runId)?.forEach(clearTimeout)
  runTimers.delete(runId)
  emitRun({ type: 'exit', runId, label, code: null, signal: 'SIGTERM' })
}
