import { describe, expect, it } from 'vitest'
import { imageSize } from './imageSize'

/** 先頭から bytes を並べ、長さを 64 バイト以上にそろえる */
function bytes(...parts: Array<number[] | string>): Uint8Array {
  const out: number[] = []
  for (const p of parts)
    out.push(...(typeof p === 'string' ? [...p].map((c) => c.charCodeAt(0)) : p))
  while (out.length < 64) out.push(0)
  return new Uint8Array(out)
}
const be16 = (n: number): number[] => [n >> 8, n & 0xff]
const be32 = (n: number): number[] => [n >>> 24, (n >> 16) & 0xff, (n >> 8) & 0xff, n & 0xff]
const le16 = (n: number): number[] => [n & 0xff, n >> 8]
const le32 = (n: number): number[] => [n & 0xff, (n >> 8) & 0xff, (n >> 16) & 0xff, n >>> 24]
const svg = (text: string): Uint8Array => new TextEncoder().encode(text)

describe('imageSize', () => {
  it('png・gif・bmp・ico', () => {
    const png = bytes(
      [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a],
      be32(13),
      'IHDR',
      be32(800),
      be32(600)
    )
    expect(imageSize(png, 'a.png')).toEqual({ width: 800, height: 600 })
    expect(imageSize(bytes('GIF89a', le16(320), le16(240)), 'a.gif')).toEqual({
      width: 320,
      height: 240
    })
    const bmp = bytes('BM', new Array(16).fill(0), le32(640), le32(-480 >>> 0))
    expect(imageSize(bmp, 'a.bmp')).toEqual({ width: 640, height: 480 })
    expect(imageSize(bytes([0, 0, 1, 0, 1, 0, 0, 0]), 'a.ico')).toEqual({ width: 256, height: 256 })
  })

  it('jpeg は APP の塊を飛ばして SOF を読む', () => {
    const app1 = [0xff, 0xe1, ...be16(10), ...new Array(8).fill(0)]
    const sof = [0xff, 0xc2, ...be16(17), 8, ...be16(1080), ...be16(1920)]
    expect(imageSize(bytes([0xff, 0xd8], app1, sof), 'a.jpg')).toEqual({
      width: 1920,
      height: 1080
    })
  })

  it('webp の VP8・VP8L・VP8X', () => {
    const riff = (chunk: string, body: number[]): Uint8Array =>
      bytes('RIFF', le32(0), 'WEBP', chunk, body)
    const vp8 = [...le32(0), 0, 0, 0, 0x9d, 0x01, 0x2a, ...le16(400), ...le16(300)]
    expect(imageSize(riff('VP8 ', vp8), 'a.webp')).toEqual({ width: 400, height: 300 })
    const bits = (400 - 1) | ((300 - 1) << 14)
    expect(imageSize(riff('VP8L', [...le32(0), 0x2f, ...le32(bits)]), 'a.webp')).toEqual({
      width: 400,
      height: 300
    })
    const x = [...le32(10), 0, 0, 0, 0, 0x8f, 0x01, 0x00, 0x2b, 0x01, 0x00]
    expect(imageSize(riff('VP8X', x), 'a.webp')).toEqual({ width: 400, height: 300 })
  })

  it('avif は ispe を読む', () => {
    const avif = bytes(
      be32(24),
      'ftypavif',
      new Array(12).fill(0),
      be32(20),
      'ispe',
      be32(0),
      be32(1200),
      be32(800)
    )
    expect(imageSize(avif, 'a.avif')).toEqual({ width: 1200, height: 800 })
  })

  it('svg は width・height、無ければ viewBox。% などは viewBox に回す', () => {
    expect(imageSize(svg('<svg width="300" height="150px">'), 'a.svg')).toEqual({
      width: 300,
      height: 150
    })
    expect(imageSize(svg('<?xml?><svg viewBox="0 0 100 50" width="100%">'), 'a.svg')).toEqual({
      width: 100,
      height: 50
    })
    expect(imageSize(svg('<svg>'), 'a.svg')).toBeUndefined()
  })

  it('知らない形式・壊れたものは undefined', () => {
    expect(imageSize(bytes('hello'), 'a.png')).toBeUndefined()
    expect(imageSize(new Uint8Array([0xff, 0xd8]), 'a.jpg')).toBeUndefined()
  })
})
