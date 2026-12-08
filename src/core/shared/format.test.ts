import { describe, expect, it } from 'vitest'
import { formatBytes, formatDateTime } from './format'

describe('formatBytes', () => {
  it('1024 ごとに単位を上げ、100 未満は小数1桁', () => {
    expect(formatBytes(512)).toBe('512 B')
    expect(formatBytes(1536)).toBe('1.5 KB')
    expect(formatBytes(245 * 1024 ** 3)).toBe('245 GB')
  })
})

describe('formatDateTime', () => {
  it('その PC の時刻で、年月日と時分を 0 で埋めて書く', () => {
    expect(formatDateTime(new Date(2026, 0, 5, 9, 3).getTime())).toBe('2026-01-05 09:03')
  })
})
