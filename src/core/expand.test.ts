import { describe, expect, it } from 'vitest'
import { expandSelect, expandVariables, usedVariables } from './expand'

const ctx = {
  launcherDir: '/repo/tools',
  workDir: '/repo',
  env: { HOME: '/home/u', 'ProgramFiles(x86)': 'C:\\PF' }
}

describe('expandVariables', () => {
  it('launcherDir・workDir・env を置き換える', () => {
    expect(expandVariables('${launcherDir}/a ${workDir}/b ${env:HOME}', ctx).value).toBe(
      '/repo/tools/a /repo/b /home/u'
    )
    expect(expandVariables('${env:ProgramFiles(x86)}', ctx).value).toBe('C:\\PF')
  })

  it('それ以外の ${...} は残す（旧名の projectDir も置き換えない）', () => {
    expect(expandVariables('echo ${HOME} ${1:-x} ${projectDir}', ctx).value).toBe(
      'echo ${HOME} ${1:-x} ${projectDir}'
    )
  })

  it('workDir が決まっていない（cwd を展開するとき）は ${workDir} を残す', () => {
    expect(expandVariables('${workDir}/x', { launcherDir: '/r', env: {} }).value).toBe(
      '${workDir}/x'
    )
  })

  it('$$ でエスケープする', () => {
    expect(expandVariables('$${launcherDir} $${workDir}', ctx).value).toBe(
      '${launcherDir} ${workDir}'
    )
  })

  it('未定義の環境変数は空文字にして名前を返す', () => {
    expect(expandVariables('a${env:NOPE}b', ctx)).toEqual({
      value: 'ab',
      missingEnv: ['NOPE'],
      missingSelect: []
    })
  })

  it('select の値を置き換える。無い ID は空文字にして名前を返し、$$ はエスケープ', () => {
    const r = expandVariables('${select:env} ${select:nope} $${select:env}', {
      ...ctx,
      select: { env: 'prod' }
    })
    expect(r).toEqual({ value: 'prod  ${select:env}', missingEnv: [], missingSelect: ['nope'] })
  })

  it('select の値を渡さないとき（cwd・md・style）は ${select:ID} を残す', () => {
    expect(expandVariables('${select:env}', ctx)).toMatchObject({
      value: '${select:env}',
      missingSelect: []
    })
  })
})

describe('usedVariables', () => {
  it('書かれた変数を、エスケープと重なりを除いて書かれた順に返す', () => {
    expect(usedVariables('${workDir}/a $${launcherDir} ${select:env} ${workDir} ${HOME}')).toEqual([
      '${workDir}',
      '${select:env}'
    ])
  })
})

describe('expandSelect', () => {
  it('select だけを置き換え、無い ID を返す', () => {
    const r = expandSelect('${select:env} ${env:X} $${select:env} ${select:no}', { env: 'prod' })
    expect(r).toEqual({ value: 'prod ${env:X} ${select:env} ', missing: ['no'] })
  })
})
