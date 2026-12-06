// 体験ページの右のチャット（吹き出しを足すのは useChat）

import { useEffect, useRef } from 'react'
import type { Chat } from '../try/useChat'

export function ChatView({
  title,
  restart,
  typing,
  chat
}: {
  title: string
  restart: string
  typing: string
  chat: Chat
}): React.JSX.Element {
  const log = useRef<HTMLDivElement>(null)
  // 新しい吹き出しが見えるよう、チャットの中だけを送る（ページはスクロールさせない）。
  // 説明が長くても押した操作（書き方）から読めるよう、最後の自分の吹き出しより下へは送らない
  useEffect(() => {
    const el = log.current
    if (!el) return
    const users = el.querySelectorAll<HTMLElement>('.s-try-user')
    const last = users[users.length - 1]
    const bottom = el.scrollHeight - el.clientHeight
    const top = last ? Math.min(bottom, last.offsetTop - 12) : bottom
    el.scrollTo({ top, behavior: 'smooth' })
  }, [chat.bubbles.length, chat.pending])

  return (
    <section className="s-try-chat" aria-label={title}>
      <div className="s-try-chat-head">
        <span>{title}</span>
        <button type="button" onClick={chat.restart}>
          {restart}
        </button>
      </div>
      <div className="s-try-chat-log" ref={log} aria-live="polite">
        {chat.bubbles.map((b) => (
          <div key={b.id} className={`s-try-bubble s-try-${b.side}`}>
            {b.body}
          </div>
        ))}
        {chat.pending > 0 && (
          <div className="s-try-bubble s-try-app s-try-typing" aria-label={typing}>
            <i></i>
            <i></i>
            <i></i>
          </div>
        )}
      </div>
    </section>
  )
}
