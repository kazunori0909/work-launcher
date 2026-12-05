import { describe, expect, it } from 'vitest'
import { folderName } from './paths'

describe('folderName', () => {
  it('最後の部分を返し、末尾の区切りは無視する', () => {
    expect(folderName('/repo/assets')).toBe('assets')
    expect(folderName('C:\\work\\repo\\')).toBe('repo')
    expect(folderName('docs/a.md')).toBe('a.md')
    expect(folderName('assets')).toBe('assets')
  })
})
