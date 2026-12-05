import { describe, expect, it } from 'vitest'
import { parseSound, parseSoundStore } from './sound'

describe('parseSound', () => {
  it('音量は 0〜1、ループは真偽値だけを受け取る', () => {
    expect(parseSound({ volume: 0.5, loop: true })).toEqual({ volume: 0.5, loop: true })
    expect(parseSound({ volume: 1.5, loop: true })).toBeUndefined()
    expect(parseSound({ volume: 0.5, loop: 'yes' })).toBeUndefined()
    expect(parseSound(null)).toBeUndefined()
  })
})

describe('parseSoundStore', () => {
  it('形の合わない値は捨てる', () => {
    expect(parseSoundStore({ a: { volume: 0, loop: false }, b: { volume: 'x' } })).toEqual({
      a: { volume: 0, loop: false }
    })
    expect(parseSoundStore([])).toBeUndefined()
  })
})
