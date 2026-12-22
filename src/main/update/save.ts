import { createHash } from 'node:crypto'
import { createWriteStream } from 'node:fs'
import { pipeline } from 'node:stream/promises'

/**
 * body を dest に書きながら SHA-256 を取り、`sha256:…` で返す。読み込み・書き込みに失敗したら例外にする。
 * onReceived には、そこまでに受け取ったバイト数を渡す
 */
export async function saveWithDigest(
  body: AsyncIterable<Uint8Array>,
  dest: string,
  onReceived: (received: number) => void
): Promise<string> {
  const hash = createHash('sha256')
  let received = 0
  await pipeline(
    body,
    async function* (chunks: AsyncIterable<Uint8Array>) {
      for await (const chunk of chunks) {
        hash.update(chunk)
        received += chunk.length
        onReceived(received)
        yield chunk
      }
    },
    createWriteStream(dest)
  )
  return `sha256:${hash.digest('hex')}`
}
