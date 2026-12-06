// 体験ページのチャットの吹き出し。押した操作をすぐに出し、少し置いてから起こることを出す

import { useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { Code } from '../../../src/renderer/src/help/parts'

/** 相手の吹き出しが出るまでの間（入力中の表示を見せる） */
const REPLY_DELAY = 600

/** 吹き出し。user は右から（押した操作）、app は左から（起こること） */
interface Bubble {
  id: number
  side: 'user' | 'app'
  body: ReactNode
}

export interface Chat {
  bubbles: Bubble[]
  /** 相手の返事を待っている数（入力中の表示） */
  pending: number
  /** yaml は押した項目の書き方、code は動くコマンド（自分の吹き出しに添える） */
  say(action: string, reply: ReactNode, options?: { yaml?: string; code?: string }): void
  restart(): void
}

/** 押した操作をすぐに出し、少し置いてから説明を出す */
export function useChat(welcome: string): Chat {
  const next = useRef(1)
  const timers = useRef<number[]>([])
  const first = useMemo<Bubble[]>(() => [{ id: 0, side: 'app', body: <p>{welcome}</p> }], [welcome])
  const [bubbles, setBubbles] = useState<Bubble[]>(first)
  const [pending, setPending] = useState(0)

  useEffect(() => () => timers.current.forEach(clearTimeout), [])

  return useMemo<Chat>(
    () => ({
      bubbles,
      pending,
      say(action, reply, options) {
        const id = next.current
        next.current += 2
        const body = (
          <>
            <p>{action}</p>
            {options?.yaml && <Code lang="yaml">{options.yaml}</Code>}
            {options?.code && <Code>{options.code}</Code>}
          </>
        )
        setBubbles((b) => [...b, { id, side: 'user', body }])
        setPending((n) => n + 1)
        timers.current.push(
          window.setTimeout(() => {
            setPending((n) => n - 1)
            setBubbles((b) => [...b, { id: id + 1, side: 'app', body: reply }])
          }, REPLY_DELAY)
        )
      },
      restart() {
        timers.current.forEach(clearTimeout)
        timers.current = []
        setPending(0)
        setBubbles(first)
      }
    }),
    [bubbles, pending, first]
  )
}
