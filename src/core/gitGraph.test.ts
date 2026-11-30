import { describe, expect, it } from 'vitest'
import type { GitCommit } from './git'
import { layoutGraph } from './gitGraph'

const commit = (hash: string, ...parents: string[]): GitCommit => ({
  hash,
  parents,
  refs: [],
  subject: hash,
  author: 'a',
  date: ''
})

describe('layoutGraph', () => {
  it('マージは右のレーンに分かれ、親で左のレーンへ戻る', () => {
    const { rows, width } = layoutGraph([commit('m', 'a', 'b'), commit('b', 'a'), commit('a')])
    expect(width).toBe(2)
    expect(rows).toEqual([
      {
        lane: 0,
        lines: [
          { x1: 0, y1: 0.5, x2: 0, y2: 1, lane: 0 },
          { x1: 0, y1: 0.5, x2: 1, y2: 1, lane: 1 }
        ]
      },
      {
        lane: 1,
        lines: [
          { x1: 1, y1: 0, x2: 1, y2: 0.5, lane: 1 },
          { x1: 1, y1: 0.5, x2: 0, y2: 1, lane: 1 },
          { x1: 0, y1: 0, x2: 0, y2: 1, lane: 0 }
        ]
      },
      { lane: 0, lines: [{ x1: 0, y1: 0, x2: 0, y2: 0.5, lane: 0 }] }
    ])
  })

  it('並びに無い親へは下端まで伸ばし、まっすぐな履歴は1レーン', () => {
    const { rows, width } = layoutGraph([commit('c', 'b'), commit('b', 'x')])
    expect(width).toBe(1)
    expect(rows[1].lines).toEqual([
      { x1: 0, y1: 0, x2: 0, y2: 0.5, lane: 0 },
      { x1: 0, y1: 0.5, x2: 0, y2: 1, lane: 0 }
    ])
  })

  it('別々のブランチの先頭は空いたレーンに置き、使い終えたレーンは次に使い回す', () => {
    const { rows } = layoutGraph([
      commit('f', 'a'), // ブランチの先頭
      commit('m', 'a'), // 別のブランチの先頭
      commit('a', 'z'),
      commit('z')
    ])
    expect(rows.map((r) => r.lane)).toEqual([0, 1, 0, 0])
  })

  it('最初の親を右のレーンも待っているときは、主な線を左に保って親の行で合流する', () => {
    const { rows } = layoutGraph([
      commit('m', 'd', 'f'), // マージ
      commit('f', 'a'), // ブランチ（右のレーン）。親は a
      commit('d', 'a'), // 主な線。親の a は右のレーンも待っている
      commit('a')
    ])
    expect(rows.map((r) => r.lane)).toEqual([0, 1, 0, 0])
    expect(rows[3].lines).toEqual([
      { x1: 0, y1: 0, x2: 0, y2: 0.5, lane: 0 },
      { x1: 1, y1: 0, x2: 0, y2: 0.5, lane: 1 }
    ])
  })
})
