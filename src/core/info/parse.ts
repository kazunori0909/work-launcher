// Mac と共通のコマンド出力の読み取り（Windows は windows.ts）

import { t } from '../i18n'
import type { AddressInfo, DriveInfo, GpuInfo, Mount, ToolInfo } from './types'

/** `Key: value` の行を読む（sw_vers など） */
export function parseKeyValues(text: string): Record<string, string> {
  const result: Record<string, string> = {}
  for (const line of text.split(/\r?\n/)) {
    const m = /^([^:]+):\s*(.*)$/.exec(line)
    if (m) result[m[1].trim()] = m[2].trim()
  }
  return result
}

/**
 * vm_stat から使用中のメモリを求める。アクティビティモニタの「使用済みメモリ」に近い
 * アクティブ + 固定 + 圧縮で占有、の合計にする（キャッシュとして空けられる分は含めない）
 */
export function usedMemoryFromVmStat(text: string): number | undefined {
  const pageSize = Number(/page size of (\d+) bytes/.exec(text)?.[1])
  const pages = (label: string): number =>
    Number(new RegExp(`^${label}:\\s+(\\d+)`, 'm').exec(text)?.[1] ?? NaN)
  const used =
    pages('Pages active') + pages('Pages wired down') + pages('Pages occupied by compressor')
  return Number.isFinite(used) && pageSize > 0 ? used * pageSize : undefined
}

/** macOS の mount の出力を読む（`/dev/disk3s1s1 on / (apfs, sealed, local)`） */
export function parseMount(text: string): Mount[] {
  const mounts: Mount[] = []
  for (const line of text.split(/\r?\n/)) {
    const m = /^(.+?) on (.+) \(([^,)]+)(?:, ([^)]*))?\)$/.exec(line)
    if (!m) continue
    mounts.push({
      device: m[1],
      mountPoint: m[2],
      type: m[3],
      flags: m[4] ? m[4].split(',').map((f) => f.trim()) : []
    })
  }
  return mounts
}

const NETWORK_TYPES = ['smbfs', 'nfs', 'afpfs', 'webdav', 'cifs']

/**
 * `hdiutil info` の出力から、ディスクイメージ（dmg など）をマウントした先を読む
 * （`/dev/disk4s1<TAB>Apple_HFS<TAB>/Volumes/Name` の3列目）
 */
export function parseImageMountPoints(text: string): string[] {
  return text
    .split(/\r?\n/)
    .filter((line) => line.startsWith('/dev/'))
    .map((line) => line.split('\t')[2]?.trim())
    .filter((p): p is string => !!p)
}

/**
 * Finder に出るボリュームだけを選ぶ（起動ディスクと /Volumes の下。nobrowse は除く）。
 * ディスクイメージ（imageMountPoints）はアプリのインストーラなどで、PC の情報ではないため除く
 */
export function selectDrives(
  mounts: Mount[],
  imageMountPoints: string[] = []
): Omit<DriveInfo, 'totalBytes' | 'freeBytes'>[] {
  return mounts
    .filter(
      (m) =>
        m.mountPoint === '/' ||
        (m.mountPoint.startsWith('/Volumes/') &&
          !m.flags.includes('nobrowse') &&
          !imageMountPoints.includes(m.mountPoint))
    )
    .map((m) => ({
      name: m.mountPoint === '/' ? t().info.bootDisk : m.mountPoint.slice('/Volumes/'.length),
      mountPoint: m.mountPoint,
      network: NETWORK_TYPES.includes(m.type)
    }))
}

/** `system_profiler SPDisplaysDataType -json` の出力から GPU を読む */
export function parseDisplays(json: string): GpuInfo[] {
  let data: unknown
  try {
    data = JSON.parse(json)
  } catch {
    return []
  }
  const list = (data as { SPDisplaysDataType?: Record<string, unknown>[] }).SPDisplaysDataType
  if (!Array.isArray(list)) return []
  return list.map((d) => {
    // spdisplays_metal4 のような値。Intel Mac では spdisplays_metal に入る
    const metal = /metal(\d+)/i.exec(
      String(d.spdisplays_mtlgpufamilysupport ?? d.spdisplays_metal ?? '')
    )?.[1]
    return {
      model: String(d.sppci_model ?? d._name ?? t().unknown),
      cores: d.sppci_cores === undefined ? undefined : String(d.sppci_cores),
      metal: metal ? `Metal ${metal}` : undefined
    }
  })
}

/** `route -n get default`（Mac）の出力から、外へ出るときに使うネットワーク部品の名前を読む */
export function parseDefaultRouteInterface(text: string): string | undefined {
  return /^\s*interface:\s*(\S+)/m.exec(text)?.[1]
}

/** os.networkInterfaces() の1件のうち、ここで使うもの */
interface NetworkAddress {
  family: string
  address: string
  internal: boolean
}

/**
 * ネットワーク部品ごとの IPv4。IPv4 が2つ以上あるときは、外へ出るときに使う部品に印を付ける
 * （1つだけなら見分ける必要が無い）
 */
export function selectAddresses(
  interfaces: Record<string, NetworkAddress[] | undefined>,
  gatewayInterface: string | undefined
): AddressInfo[] {
  const list = Object.entries(interfaces).flatMap(([name, entries]) =>
    (entries ?? [])
      .filter((a) => a.family === 'IPv4' && !a.internal)
      .map((a) => ({ name, address: a.address }))
  )
  if (list.length < 2 || !gatewayInterface) return list
  return list.map((a) => (a.name === gatewayInterface ? { ...a, gateway: true } : a))
}

/** コマンドの結果からバージョンを取る。出力が空なら未インストールとみなす */
export function toolResult(
  ok: boolean,
  output: string,
  pattern?: string
): Pick<ToolInfo, 'version' | 'mismatch'> {
  if (!ok) return {}
  const version = extractVersion(output, pattern)
  if (version) return { version }
  return pattern && output.trim() ? { mismatch: true } : {}
}

/** バージョンを出力から抜き出す。pattern があれば1つ目のグループ、無ければ最初の空でない行 */
export function extractVersion(output: string, pattern?: string): string | undefined {
  if (pattern) {
    const m = new RegExp(pattern, 'm').exec(output)
    return m?.[1] ?? m?.[0]
  }
  return (
    output
      .split(/\r?\n/)
      .map((l) => l.trim())
      .find(Boolean) || undefined
  )
}
