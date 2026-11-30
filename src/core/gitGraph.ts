import type { GitCommit } from './git'

// 履歴の図の、レーン（縦の線の位置）の割り当て。画面は行ごとに点と線を描くだけにする

/** 1行の中の線。x はレーンの番号、y は 0（行の上端）・0.5（点の高さ）・1（行の下端） */
export interface GraphLine {
  x1: number
  y1: 0 | 0.5
  x2: number
  y2: 0.5 | 1
  /** 色を決めるレーン */
  lane: number
}

export interface GraphRow {
  /** 点を置くレーン */
  lane: number
  lines: GraphLine[]
}

/**
 * コミットの並び（子が親より先）から、行ごとの点と線を作る。width は使うレーンの数。
 * 並びに無い親（取った件数より古いもの）へは、行の下端まで線を伸ばしておく
 */
export function layoutGraph(commits: GitCommit[]): { rows: GraphRow[]; width: number } {
  /** レーンごとに、次に来るのを待っているコミット */
  const lanes: (string | undefined)[] = []
  const free = (): number => {
    const i = lanes.indexOf(undefined)
    return i < 0 ? lanes.length : i
  }
  let width = 0
  const rows = commits.map((c): GraphRow => {
    const before = [...lanes]
    let lane = lanes.indexOf(c.hash)
    if (lane < 0) lane = free()
    const lines: GraphLine[] = []
    // 上から来る線: このコミットを待っていたレーンは点へ寄せ、ほかはそのまま通す
    before.forEach((h, j) => {
      if (h === undefined) return
      if (h === c.hash) {
        lines.push({ x1: j, y1: 0, x2: lane, y2: 0.5, lane: j })
        lanes[j] = undefined
      }
    })
    // 下へ出る線: 最初の親は同じレーン（左のレーンも待っていればそちらへ寄せる。右なら親の行で合流させ、
    // 主な線を左に保つ）。ほかの親は待っているレーンか空いたレーンへ
    c.parents.forEach((p, k) => {
      const waiting = lanes.indexOf(p)
      let to = k === 0 && !(waiting >= 0 && waiting < lane) ? lane : waiting
      if (to < 0) to = free()
      if (lanes[to] === undefined) lanes[to] = p
      lines.push({
        x1: lane,
        y1: 0.5,
        x2: to,
        y2: 1,
        lane: to === lane ? lane : Math.max(to, lane)
      })
    })
    before.forEach((h, j) => {
      if (h !== undefined && h !== c.hash && lanes[j] === h) {
        lines.push({ x1: j, y1: 0, x2: j, y2: 1, lane: j })
      }
    })
    while (lanes.length > 0 && lanes.at(-1) === undefined) lanes.pop()
    width = Math.max(width, before.length, lanes.length, lane + 1)
    return { lane, lines }
  })
  return { rows, width }
}
