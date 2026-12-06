// Info の画面とコピー用のテキストに出す文言。画面から使うため、node: モジュールに依存させない

import { t } from '../i18n'
import type {
  DriveInfo,
  GpuInfo,
  InfoGroup,
  InfoRow,
  InfoSection,
  LanguageInfo,
  MemoryModules,
  SystemInfo,
  ToolInfo
} from './types'

/** ツールの枠の下に置く、脆弱性の情報のサイト（Cloudflare Radar の Zero Wire） */
export const VULN_INFO_URL = 'https://radar.cloudflare.com/zero-wire'

export function toolVersionLabel(tool: ToolInfo): string {
  if (tool.version) return tool.version
  if (tool.unsupported) return t().info.unsupported
  return tool.mismatch ? t().info.mismatch : t().info.notInstalled
}

export function formatBytes(bytes: number): string {
  const units = ['B', 'KB', 'MB', 'GB', 'TB']
  let v = bytes
  let i = 0
  while (v >= 1024 && i < units.length - 1) {
    v /= 1024
    i++
  }
  return `${v >= 100 || i === 0 ? Math.round(v) : v.toFixed(1)} ${units[i]}`
}

export function osLabel(info: SystemInfo): string {
  const { name, version, build, arch } = info.os
  return `${name} ${version}${build ? ` (${build})` : ''} ${arch}`
}

/** モデル名の後ろに付ける括弧書き（コア数・Metal・ドライバーのバージョン）。無ければ undefined */
export function gpuDetail(gpu: GpuInfo): string | undefined {
  const parts = [
    gpu.cores && t().info.cores(gpu.cores),
    gpu.metal,
    // GPU の行なので、Ver. だけでドライバーのバージョンと分かる
    gpu.driver && `Ver. ${gpu.vendorDriver ? `${gpu.vendorDriver} / ` : ''}${gpu.driver}`
  ]
  const extra = t().list(parts.filter((p): p is string => Boolean(p)))
  return extra ? t().paren(extra) : undefined
}

export function gpuLabel(gpu: GpuInfo): string {
  return gpu.model + (gpuDetail(gpu) ?? '')
}

export function memoryLabel(memory: SystemInfo['memory']): string {
  const total = formatBytes(memory.totalBytes)
  return memory.usedBytes === undefined
    ? total
    : total + t().paren(t().info.used(formatBytes(memory.usedBytes)))
}

/** 内訳の容量。メモリは GB 単位で揃うことが多いので、割り切れれば小数を付けない */
function moduleSize(bytes: number): string {
  const gb = bytes / 1024 ** 3
  return Number.isInteger(gb) ? `${gb} GB` : formatBytes(bytes)
}

/** 例: 8 GB × 2・DDR4-2667・スロット 2/4 */
export function memoryModulesLabel(m: MemoryModules): string {
  const sizes = m.sizes.map(moduleSize)
  const capacity = sizes.every((s) => s === sizes[0])
    ? sizes.length > 1
      ? `${sizes[0]} × ${sizes.length}`
      : sizes[0]
    : sizes.join(' + ')
  const speed =
    m.type && m.speedMHz
      ? `${m.type}-${m.speedMHz}`
      : (m.type ?? (m.speedMHz ? `${m.speedMHz} MHz` : undefined))
  const slots = m.slots ? t().info.slots(m.sizes.length, m.slots) : undefined
  return t().list([capacity, speed, slots].filter((p): p is string => Boolean(p)))
}

/** 例: 表示 ja・地域 ja-JP・システム ja-JP（cp932） */
export function languageLabel(language: LanguageInfo): string {
  const { display, region, systemLocale: s } = language
  const parts = [t().info.display(display.join(', ') || t().unknown), t().info.region(region)]
  if (s) parts.push(t().info.system(s.name + (s.codePage ? t().paren(`cp${s.codePage}`) : '')))
  return t().list(parts)
}

/** システムの情報を見出しごとに分けた行。画面とコピー用のテキストで同じものを並べる */
export function systemGroups(info: SystemInfo): InfoGroup[] {
  const { language, memory } = info
  const row = (label: string, value: string): InfoRow => ({ label, value })
  return [
    {
      key: 'pc',
      title: 'PC',
      rows: [
        row(t().info.computerName, info.computerName),
        row(t().info.userName, info.userName),
        ...info.addresses.map((a) => row('IP', a.address + t().paren(a.name)))
      ]
    },
    {
      key: 'os',
      title: 'OS',
      rows: [row('OS', osLabel(info)), row(t().info.language, languageLabel(language))]
    },
    {
      key: 'hardware',
      title: t().info.hardware,
      rows: [
        row('CPU', info.cpu.model + t().paren(t().info.cores(info.cpu.cores))),
        {
          label: t().info.memory,
          value: memoryLabel(memory),
          sub: memory.modules && memoryModulesLabel(memory.modules)
        },
        // 画面では長いモデル名と括弧書きを分けて出す。テキストは1行のまま
        ...info.gpus.map((g) => ({
          label: 'GPU',
          value: g.model,
          sub: gpuDetail(g),
          subInline: true
        }))
      ]
    }
  ]
}

/** コピー用のテキストの1行（補足があれば続ける） */
function rowText(r: InfoRow): string {
  const sub = r.sub === undefined ? '' : r.subInline ? r.sub : `\n  ${r.sub}`
  return `${r.label}: ${r.value}${sub}`
}

export function driveLabel(drive: DriveInfo): string {
  if (drive.totalBytes === undefined || drive.freeBytes === undefined) return t().info.noDrive
  return t().info.free(formatBytes(drive.freeBytes), formatBytes(drive.totalBytes))
}

/** 枠ごとのコピー用テキスト。画面の枠と同じ順に並べる */
export function infoSections(info: SystemInfo): InfoSection[] {
  return [
    ...systemGroups(info).map((g) => ({
      key: g.key,
      title: g.title,
      lines: g.rows.map(rowText)
    })),
    {
      key: 'tools',
      title: t().info.tools,
      lines: info.tools.map((t) => `${t.name}: ${toolVersionLabel(t)}`)
    },
    {
      key: 'drives',
      title: t().info.drives,
      lines: info.drives.map(
        (d) => `${d.name}${d.network ? t().info.network : ''}: ${driveLabel(d)}`
      )
    },
    {
      key: 'env',
      title: t().info.env,
      lines: info.env.map((e) => `${e.name}=${e.value ?? t().notSet}`)
    },
    {
      key: 'registry',
      title: t().info.registry,
      lines: (info.registry ?? []).map((r) => `${r.name}=${r.value ?? t().notSet}`)
    }
  ]
}

export function sectionText(section: InfoSection): string {
  return [`[${section.title}]`, ...section.lines].join('\n') + '\n'
}

/** 問い合わせなどに貼り付けるテキスト。枠ごとのテキストをつなげる */
export function infoText(info: SystemInfo): string {
  return [
    `WorkLauncher: ${info.app.version}（Electron ${info.app.electron}）\n`,
    ...infoSections(info)
      .filter((s) => s.lines.length > 0)
      .map(sectionText)
  ].join('\n')
}
