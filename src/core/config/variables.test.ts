import { describe, expect, it } from 'vitest'
import { effectiveCwd, resolveConfigPath, resolveWorkDir, variableContext } from './variables'
import type { Item, Page } from '../page/types'
import type { Project } from './types'

describe('resolveConfigPath', () => {
  it('相対パスは launcherDir 起点、絶対パスはそのまま', () => {
    expect(resolveConfigPath('../scripts', '/w/repo', 'darwin')).toBe('/w/scripts')
    expect(resolveConfigPath('/opt/s', '/w/repo', 'darwin')).toBe('/opt/s')
    expect(resolveConfigPath('tools\\a', '/w/repo', 'darwin')).toBe('/w/repo/tools/a')
    expect(resolveConfigPath('tools/a', 'C:\\repo', 'win32')).toBe('C:\\repo\\tools\\a')
    expect(resolveConfigPath('D:\\s', 'C:\\repo', 'win32')).toBe('D:\\s')
  })
})

const exec = (cwd?: string): Item => ({ kind: 'exec', scripts: { sh: 'x' }, cwd })
const page = (cwd?: string): Page => ({ id: 'p', cwd, items: [] })
const project = (cwd?: string): Project => ({
  cwd,
  styles: [],
  scripts: [],
  pages: [],
  info: { env: [], tools: [], registry: [] }
})

describe('effectiveCwd', () => {
  it('項目 → ページ → 最上位の順に引き継ぐ', () => {
    expect(effectiveCwd(project('a'), page('b'), exec('c'))).toBe('c')
    expect(effectiveCwd(project('a'), page('b'), exec())).toBe('b')
    expect(effectiveCwd(project('a'), page(), exec())).toBe('a')
    expect(effectiveCwd(project(), page(), exec())).toBeUndefined()
  })

  it('ページ・項目を省けば最上位。実行系以外の項目の cwd は見ない', () => {
    expect(effectiveCwd(project('a'))).toBe('a')
    const open = { kind: 'open', path: 'x' } as Item
    expect(effectiveCwd(project('a'), page('b'), open)).toBe('b')
  })
})

describe('作業フォルダ', () => {
  it('resolveWorkDir: 変数を置き換えて launcherDir 起点で解決する。無ければ launcherDir', () => {
    const env = { ROOT: '/w' }
    expect(resolveWorkDir('../..', '/repo/tools/launcher', env, 'darwin').dir).toBe('/repo')
    expect(resolveWorkDir('${env:ROOT}/x', '/repo', env, 'darwin').dir).toBe('/w/x')
    expect(resolveWorkDir(undefined, '/repo', env, 'darwin').dir).toBe('/repo')
  })

  it('variableContext: 最上位の cwd から workDir を作る', () => {
    expect(variableContext(project('..'), '/repo/tools', {}, page(), undefined, 'darwin')).toEqual({
      launcherDir: '/repo/tools',
      workDir: '/repo',
      env: {}
    })
  })
})
