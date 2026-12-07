import { describe, expect, it } from 'vitest'
import type { Project } from '../config/types'
import {
  scmTools,
  commandLine,
  gitRunCommands,
  LOG_COMMAND,
  logCommand,
  parseBranches,
  parseLog,
  parseStatus,
  repoDirName,
  repoHostName,
  repoWebUrl
} from './git'

describe('repoDirName', () => {
  it('git clone と同じフォルダ名を作る', () => {
    expect(repoDirName('https://github.com/org/app.git')).toBe('app')
    expect(repoDirName('git@github.com:org/app.git')).toBe('app')
    expect(repoDirName('https://github.com/org/app/')).toBe('app')
    expect(repoDirName('git@host:app')).toBe('app')
    expect(repoDirName('..\\repos\\Tool.GIT')).toBe('Tool')
  })
})

describe('parseStatus', () => {
  it('ブランチ・追いかける先・先行と遅れ・変更の数を読む', () => {
    const text = [
      '# branch.oid 0123abc',
      '# branch.head main',
      '# branch.upstream origin/main',
      '# branch.ab +2 -3',
      '1 .M N... 100644 100644 100644 aaa bbb src/a.ts',
      '? new.txt',
      ''
    ].join('\n')
    expect(parseStatus(text)).toEqual({
      branch: 'main',
      upstream: 'origin/main',
      ahead: 2,
      behind: 3,
      changes: 2
    })
  })

  it('追いかける先が無い・detached', () => {
    expect(parseStatus('# branch.oid abc\n# branch.head (detached)\n')).toEqual({
      detached: true,
      changes: 0
    })
  })
})

describe('parseBranches', () => {
  it('手元のブランチを並べる', () => {
    expect(parseBranches('main\nfeat/a\r\n\n')).toEqual(['main', 'feat/a'])
  })
})

describe('gitRunCommands', () => {
  const repo = { url: 'https://example.com/app.git', branch: 'develop' }
  it('clone は親フォルダで、branch を付けてフォルダ名を指定する', () => {
    expect(gitRunCommands('clone', repo, '/w/app')).toEqual({
      cwd: '/w',
      commands: [
        ['git', 'clone', '--branch', 'develop', '--', 'https://example.com/app.git', 'app']
      ]
    })
    expect(gitRunCommands('clone', { url: 'u' }, 'C:\\w\\app').cwd).toBe('C:\\w')
  })

  it('戻すは fetch してから追いかける先に合わせ、完全に戻すは clean もする（-x は付けない）', () => {
    expect(gitRunCommands('reset', repo, '/w/app')).toEqual({
      cwd: '/w/app',
      commands: [
        ['git', 'fetch', '--prune'],
        ['git', 'reset', '--hard', '@{upstream}']
      ]
    })
    expect(gitRunCommands('resetClean', repo, '/w/app').commands.at(-1)).toEqual([
      'git',
      'clean',
      '-fd'
    ])
  })

  it('checkout は選んだブランチへ', () => {
    expect(gitRunCommands('checkout', repo, '/w/app', 'feat/a').commands).toEqual([
      ['git', 'checkout', 'feat/a']
    ])
  })
})

describe('logCommand', () => {
  it('既定はいまのブランチだけ、all なら --all を足す', () => {
    expect(logCommand(false)).toEqual(LOG_COMMAND)
    expect(logCommand(true)).toEqual([...LOG_COMMAND, '--all'])
  })
})

describe('parseLog', () => {
  it('コミット・親・ブランチ名を読む', () => {
    const s = '\x1f'
    const text = [
      `m1${s}a1 b1${s}HEAD -> refs/heads/master, refs/remotes/origin/master, refs/heads/feat/a, tag: refs/tags/v1${s}Merge #6${s}A B${s}2014-03-06 08:06`,
      `b1${s}a1${s}HEAD${s}New line${s}C${s}2014-03-06 08:00`,
      `a1${s}${s}${s}first commit${s}A B${s}2011-01-26 19:06`,
      ''
    ].join('\n')
    expect(parseLog(text)).toEqual([
      {
        hash: 'm1',
        parents: ['a1', 'b1'],
        refs: [
          { name: 'master', kind: 'head' },
          { name: 'origin/master', kind: 'remote' },
          { name: 'feat/a', kind: 'branch' },
          { name: 'v1', kind: 'tag' }
        ],
        subject: 'Merge #6',
        author: 'A B',
        date: '2014-03-06 08:06'
      },
      {
        hash: 'b1',
        parents: ['a1'],
        refs: [{ name: 'HEAD', kind: 'head' }],
        subject: 'New line',
        author: 'C',
        date: '2014-03-06 08:00'
      },
      {
        hash: 'a1',
        parents: [],
        refs: [],
        subject: 'first commit',
        author: 'A B',
        date: '2011-01-26 19:06'
      }
    ])
  })
})

describe('commandLine', () => {
  it('空白を含む引数は囲む', () => {
    expect(commandLine(['git', 'clone', '--', 'u', 'a b'])).toBe('git clone -- u "a b"')
  })
})

describe('repoWebUrl', () => {
  it.each([
    ['https://github.com/org/app.git', 'https://github.com/org/app'],
    ['https://github.com/org/app', 'https://github.com/org/app'],
    ['https://user:token@example.com/group/sub/app.git/', 'https://example.com/group/sub/app'],
    ['git@github.com:org/app.git', 'https://github.com/org/app'],
    ['github.com:org/app', 'https://github.com/org/app'],
    ['ssh://git@example.com:2222/org/app.git', 'https://example.com/org/app'],
    ['git://example.com/app.git', 'https://example.com/app'],
    ['git@ssh.dev.azure.com:v3/acme/proj/app', 'https://dev.azure.com/acme/proj/_git/app'], // personal-info:allow（Azure DevOps の SSH の形）
    ['https://dev.azure.com/acme/proj/_git/app', 'https://dev.azure.com/acme/proj/_git/app']
  ])('%s → %s', (url, web) => {
    expect(repoWebUrl(url)).toBe(web)
  })

  it.each(['../app', '/srv/git/app.git', 'C:\\repos\\app', 'file:///srv/git/app.git'])(
    'ページを作れない %s',
    (url) => {
      expect(repoWebUrl(url)).toBeUndefined()
    }
  )
})

describe('repoHostName', () => {
  it.each([
    ['https://github.com/org/app', 'GitHub'],
    ['https://gitlab.com/group/app', 'GitLab'],
    ['https://bitbucket.org/team/app', 'Bitbucket'],
    ['https://dev.azure.com/acme/proj/_git/app', 'Azure DevOps'],
    ['https://git.example.com/org/app', 'git.example.com']
  ])('%s → %s', (url, name) => {
    expect(repoHostName(url)).toBe(name)
  })
})

describe('scmTools', () => {
  const project = {
    scm: {
      open: [
        { label: 'bat だけ', scripts: { bat: 'a' } },
        { label: 'VS Code', icon: 'code', scripts: { sh: 'code .', bat: 'code .' } }
      ],
      git: {}
    }
  } as unknown as Project

  it('この OS で動かせるものだけを、scm.open での位置つきで返す', () => {
    expect(scmTools(project, 'darwin')).toEqual([{ label: 'VS Code', icon: 'code', index: 1 }])
    expect(scmTools(project, 'win32').map((x) => x.index)).toEqual([0, 1])
    expect(scmTools(undefined, 'darwin')).toEqual([])
  })
})
