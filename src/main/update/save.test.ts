import { createHash } from 'node:crypto'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { saveWithDigest } from './save'

const chunk = new Uint8Array(100_000).fill(1)
const body = (): ReadableStream<Uint8Array> =>
  new ReadableStream({
    start(c) {
      for (let i = 0; i < 3; i++) c.enqueue(chunk)
      c.close()
    }
  })

describe('saveWithDigest', () => {
  let dir: string
  beforeEach(async () => {
    dir = await mkdtemp(path.join(os.tmpdir(), 'wl-save-'))
  })
  afterEach(() => rm(dir, { recursive: true, force: true }))

  it('書いた中身の SHA-256 と、受け取った量を返す', async () => {
    const dest = path.join(dir, 'a.bin')
    const received: number[] = []
    const digest = await saveWithDigest(body(), dest, (n) => received.push(n))
    const written = await readFile(dest)
    expect(written.length).toBe(300_000)
    expect(digest).toBe(`sha256:${createHash('sha256').update(written).digest('hex')}`)
    expect(received).toEqual([100_000, 200_000, 300_000])
  })

  it('書き込めなければ、止まらずに例外にする', async () => {
    const dest = path.join(dir, 'none', 'a.bin')
    await expect(saveWithDigest(body(), dest, () => {})).rejects.toMatchObject({ code: 'ENOENT' })
  })

  it('途中で受け取れなくなったら例外にする', async () => {
    const broken = new ReadableStream<Uint8Array>({
      start(c) {
        c.enqueue(chunk)
        c.error(new Error('切れた'))
      }
    })
    await expect(saveWithDigest(broken, path.join(dir, 'a.bin'), () => {})).rejects.toThrow(
      '切れた'
    )
  })
})
