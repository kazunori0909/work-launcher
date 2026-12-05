import { describe, expect, it } from 'vitest'
import { compareVersions, parseLatestRelease, pickAsset, updateAction } from './update'
import type { ReleaseAsset, UpdateTarget } from './update'

const asset = (name: string): ReleaseAsset => ({
  name,
  url: `https://example.com/${name}`,
  digest: 'sha256:00',
  size: 1
})

// 0.6.0 の Release に並んでいる名前
const assets = [
  'SHA256SUMS.txt',
  'work-launcher-0.6.0-mac-apple-silicon-arm64.dmg',
  'work-launcher-0.6.0-mac-intel-x64.dmg',
  'work-launcher-0.6.0-win-x64-portable.exe',
  'work-launcher-0.6.0-win-x64-setup.exe',
  'work-launcher-sample-0.6.0.zip'
].map(asset)

const target = (t: Partial<UpdateTarget>): UpdateTarget => ({
  platform: 'win32',
  arch: 'x64',
  portable: false,
  ...t
})

describe('compareVersions', () => {
  it('数の大きさで比べる', () => {
    expect(compareVersions('0.10.0', '0.9.9')).toBeGreaterThan(0)
    expect(compareVersions('v1.0.0', '1.0.0')).toBe(0)
    expect(compareVersions('0.7.0', '0.7.1')).toBeLessThan(0)
  })

  it('プレリリースは正式なものより古い', () => {
    expect(compareVersions('1.0.0-beta.1', '1.0.0')).toBeLessThan(0)
    expect(compareVersions('1.0.0-beta.2', '1.0.0-beta.10')).toBeLessThan(0)
    expect(compareVersions('1.0.0-alpha', '1.0.0-beta')).toBeLessThan(0)
    expect(compareVersions('1.0.0-beta', '1.0.0-beta.1')).toBeLessThan(0)
  })

  it('読めないバージョンは同じとみなす（知らせない）', () => {
    expect(compareVersions('nightly', '0.7.0')).toBe(0)
  })
})

describe('parseLatestRelease', () => {
  it('タグの v を外し、配布物を読む', () => {
    const r = parseLatestRelease({
      tag_name: 'v0.8.0',
      html_url: 'https://github.com/o/r/releases/tag/v0.8.0',
      assets: [
        { name: 'a.dmg', browser_download_url: 'https://x/a.dmg', digest: 'sha256:ab', size: 3 },
        { name: 'b' }
      ]
    })
    expect(r).toEqual({
      version: '0.8.0',
      page: 'https://github.com/o/r/releases/tag/v0.8.0',
      assets: [{ name: 'a.dmg', url: 'https://x/a.dmg', digest: 'sha256:ab', size: 3 }]
    })
  })

  it('形が違えば undefined', () => {
    expect(parseLatestRelease({ message: 'API rate limit exceeded' })).toBeUndefined()
    expect(parseLatestRelease({ tag_name: 'latest', html_url: 'x' })).toBeUndefined()
    expect(parseLatestRelease(null)).toBeUndefined()
  })
})

describe('pickAsset', () => {
  it('Windows のインストール版は setup.exe', () => {
    expect(pickAsset(assets, target({}))?.name).toBe('work-launcher-0.6.0-win-x64-setup.exe')
  })

  it('Mac は CPU に合う dmg', () => {
    expect(pickAsset(assets, target({ platform: 'darwin', arch: 'arm64' }))?.name).toBe(
      'work-launcher-0.6.0-mac-apple-silicon-arm64.dmg'
    )
    expect(pickAsset(assets, target({ platform: 'darwin', arch: 'x64' }))?.name).toBe(
      'work-launcher-0.6.0-mac-intel-x64.dmg'
    )
  })

  it('ポータブル版・合うものが無い CPU・Linux は落とさない', () => {
    expect(pickAsset(assets, target({ portable: true }))).toBeUndefined()
    expect(pickAsset(assets, target({ arch: 'arm64' }))).toBeUndefined()
    expect(pickAsset(assets, target({ platform: 'linux' }))).toBeUndefined()
  })
})

describe('updateAction', () => {
  it('配布物ごとに決まる', () => {
    expect(updateAction(target({}))).toBe('install')
    expect(updateAction(target({ platform: 'darwin' }))).toBe('open')
    expect(updateAction(target({ portable: true }))).toBe('page')
    expect(updateAction(target({ platform: 'linux' }))).toBe('page')
  })
})
