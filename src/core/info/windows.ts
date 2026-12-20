// Windows の情報を取る PowerShell と、その出力・レジストリのパスの読み取り

import { t } from '../i18n'
import type { GpuInfo, MemoryModules, WindowsInfo } from './types'

/**
 * Windows の OS・GPU・ドライブの一覧を JSON で出す PowerShell。
 * ドライブの容量はここでは取らない（応答の無いネットワークドライブで待たされうるため、statfs で別に読む）
 */
export function windowsInfoScript(drives: boolean): string {
  return [
    "$ErrorActionPreference = 'SilentlyContinue'",
    '[Console]::OutputEncoding = [Text.Encoding]::UTF8',
    '$os = Get-CimInstance Win32_OperatingSystem',
    "$cv = Get-ItemProperty 'HKLM:\\SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion'",
    '@{',
    '  os = @{ caption = $os.Caption; build = $cv.CurrentBuild; ubr = $cv.UBR; displayVersion = $cv.DisplayVersion }',
    '  gpus = @(Get-CimInstance Win32_VideoController | ForEach-Object { @{ name = $_.Name; driver = $_.DriverVersion; pnp = $_.PNPDeviceID } })',
    '  memory = @(Get-CimInstance Win32_PhysicalMemory | ForEach-Object { @{ capacity = $_.Capacity; type = $_.SMBIOSMemoryType; speed = $_.ConfiguredClockSpeed } })',
    '  slots = (Get-CimInstance Win32_PhysicalMemoryArray | Measure-Object MemoryDevices -Sum).Sum',
    '  locale = & { $l = Get-WinSystemLocale; @{ name = $l.Name; codePage = $l.TextInfo.OEMCodePage } }',
    // 外のアドレス（文書用の 192.0.2.1）への経路を調べるだけで、通信はしない
    "  gateway = Find-NetRoute -RemoteIPAddress '192.0.2.1' | Select-Object -First 1 -ExpandProperty InterfaceAlias",
    // 渡した順に1つずつ返す。バイナリは16進、複数行の文字列は改行でつなぐ
    `  registry = @(if ($env:${REGISTRY_ENV}) { ($env:${REGISTRY_ENV} | ConvertFrom-Json) | ForEach-Object {`,
    "    $v = (Get-ItemProperty -LiteralPath ('Registry::' + $_.key) -Name $_.value).($_.value)",
    "    if ($v -is [byte[]]) { $v = ($v | ForEach-Object { $_.ToString('x2') }) -join ' ' }",
    '    elseif ($v -is [array]) { $v = $v -join [char]10 }',
    '    @{ value = if ($null -eq $v) { $null } else { [string]$v } }',
    '  } })',
    drives
      ? '  drives = @(Get-CimInstance Win32_LogicalDisk -Property DeviceID,VolumeName,DriveType,ProviderName | ForEach-Object { @{ id = $_.DeviceID; label = $_.VolumeName; type = $_.DriveType; provider = $_.ProviderName } })'
      : '  drives = @()',
    '} | ConvertTo-Json -Depth 4 -Compress'
  ].join('\n')
}

const HIVES: Record<string, string> = {
  HKLM: 'HKEY_LOCAL_MACHINE',
  HKCU: 'HKEY_CURRENT_USER',
  HKCR: 'HKEY_CLASSES_ROOT',
  HKU: 'HKEY_USERS',
  HKCC: 'HKEY_CURRENT_CONFIG'
}

/** PowerShell に渡すときの既定値の名前 */
const DEFAULT_VALUE = '(default)'

/**
 * `HKLM\SOFTWARE\キー\値の名前` を、キー（HKEY_ で始まる正式な名前）と値の名前に分ける。
 * `\` で終われば既定値。ハイブが分からなければ undefined
 */
export function parseRegistryPath(p: string): { key: string; value: string } | undefined {
  const i = p.indexOf('\\')
  if (i < 0) return undefined
  const hive = p.slice(0, i).toUpperCase()
  const root = HIVES[hive] ?? (Object.values(HIVES).includes(hive) ? hive : undefined)
  const rest = p.slice(i + 1)
  if (!root || !rest) return undefined
  const j = rest.lastIndexOf('\\')
  return {
    key: j < 0 ? root : `${root}\\${rest.slice(0, j)}`,
    value: rest.slice(j + 1) || DEFAULT_VALUE
  }
}

/** 名前を書かなかったときの表示名。値の名前（既定値ならキーの最後の部分） */
export function registryDefaultName(p: string): string {
  const parsed = parseRegistryPath(p)
  if (!parsed) return p
  return parsed.value === DEFAULT_VALUE
    ? parsed.key.slice(parsed.key.lastIndexOf('\\') + 1)
    : parsed.value
}

/** windowsInfoScript にレジストリのパスを渡す環境変数（JSON。引用符や空白で崩れないように） */
export const REGISTRY_ENV = 'WORK_LAUNCHER_REGISTRY'

// Win32_PhysicalMemory の SMBIOSMemoryType
const MEMORY_TYPES: Record<number, string> = {
  20: 'DDR',
  21: 'DDR2',
  24: 'DDR3',
  26: 'DDR4',
  27: 'LPDDR',
  28: 'LPDDR2',
  29: 'LPDDR3',
  30: 'LPDDR4',
  34: 'DDR5',
  35: 'LPDDR5'
}

// Win32_LogicalDisk の DriveType。2 リムーバブル・3 固定・4 ネットワーク（5 の光学ドライブなどは出さない）
const DRIVE_TYPES = [2, 3, 4]

/** windowsInfoScript の出力を読む。読めなければ undefined */
export function parseWindowsInfo(json: string): WindowsInfo | undefined {
  let data: Record<string, unknown>
  try {
    data = JSON.parse(json)
  } catch {
    return undefined
  }
  const str = (v: unknown): string | undefined =>
    v === null || v === undefined || v === '' ? undefined : String(v)
  const list = (v: unknown): Record<string, unknown>[] =>
    Array.isArray(v) ? v : v && typeof v === 'object' ? [v as Record<string, unknown>] : []

  const o = (data.os ?? {}) as Record<string, unknown>
  const caption = str(o.caption)
  const build = str(o.build)
  const os = caption
    ? {
        name: caption,
        version: str(o.displayVersion) ?? '',
        build: build && (o.ubr !== undefined && o.ubr !== null ? `${build}.${o.ubr}` : build)
      }
    : undefined

  const allGpus = list(data.gpus)
  // 実体のある GPU（PCI）があれば、仮想のディスプレイアダプター（リモート用など）は除く
  const physical = allGpus.filter((g) => String(g.pnp ?? '').startsWith('PCI\\'))
  const gpus = (physical.length > 0 ? physical : allGpus).map((g): GpuInfo => {
    const driver = str(g.driver)
    const nvidia = /VEN_10DE/i.test(String(g.pnp ?? '')) || /^NVIDIA/i.test(String(g.name ?? ''))
    return {
      model: str(g.name) ?? t().unknown,
      driver,
      vendorDriver: nvidia && driver ? nvidiaDriverVersion(driver) : undefined
    }
  })

  const drives = list(data.drives)
    .filter((d) => DRIVE_TYPES.includes(Number(d.type)) && str(d.id))
    .map((d) => {
      const id = String(d.id)
      const network = Number(d.type) === 4
      const label = str(d.label) ?? (network ? str(d.provider) : undefined)
      return { name: label ? `${label} (${id})` : id, mountPoint: `${id}\\`, network }
    })

  const modules = list(data.memory).filter((m) => Number(m.capacity) > 0)
  const num = (v: unknown): number | undefined => (Number(v) > 0 ? Number(v) : undefined)
  const memoryModules: MemoryModules | undefined =
    modules.length > 0
      ? {
          sizes: modules.map((m) => Number(m.capacity)),
          type: MEMORY_TYPES[Number(modules[0].type)],
          speedMHz: num(modules[0].speed),
          slots: num(data.slots)
        }
      : undefined

  const l = (data.locale ?? {}) as Record<string, unknown>
  const localeName = str(l.name)
  const systemLocale = localeName ? { name: localeName, codePage: num(l.codePage) } : undefined

  const registry = list(data.registry).map((r) =>
    r.value === null || r.value === undefined ? undefined : String(r.value)
  )

  return {
    os,
    gpus,
    drives,
    memoryModules,
    systemLocale,
    registry,
    gatewayInterface: str(data.gateway)
  }
}

/** NVIDIA のドライバーのバージョンを NVIDIA の表記にする（32.0.15.7216 → 572.16） */
export function nvidiaDriverVersion(driver: string): string | undefined {
  const parts = driver.split('.')
  if (parts.length !== 4 || !parts.every((p) => /^\d+$/.test(p))) return undefined
  const digits = (parts[2] + parts[3].padStart(4, '0')).slice(-5)
  if (digits.length < 5) return undefined
  return `${Number(digits.slice(0, 3))}.${digits.slice(3)}`
}

/**
 * レジストリの PATH（Machine・User の順に `;` でつなぐ）を出す PowerShell。
 * インストーラが書き換えるのはレジストリで、起動したアプリの PATH は古いまま（起動元によっても変わる）。
 * GetEnvironmentVariable は %SystemRoot% などを展開して返す
 */
export const WINDOWS_PATH_SCRIPT = [
  '[Console]::OutputEncoding = [Text.Encoding]::UTF8',
  "[Environment]::GetEnvironmentVariable('Path','Machine') + ';' + [Environment]::GetEnvironmentVariable('Path','User')"
].join('; ')

/**
 * PATH を差し替える環境変数。Windows の環境変数の名前は大文字小文字を区別せず、
 * process.env を展開すると `Path` のような元の名前で出るため、同じ名前で上書きする
 */
export function pathEnv(
  current: Record<string, string | undefined>,
  path: string
): Record<string, string> {
  const name = Object.keys(current).find((k) => k.toUpperCase() === 'PATH') ?? 'PATH'
  return { [name]: path }
}
