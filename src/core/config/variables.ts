import path from 'node:path'
import { expandVariables } from './expand'
import type { VariableContext } from './expand'
import type { Item, Page } from '../page/types'
import type { Project } from './types'

/** 設定に書いたパス（変数置き換え済み）を絶対パスにする。相対パスは base（launcherDir か workDir）起点 */
export function resolveConfigPath(
  p: string,
  base: string,
  platform: NodeJS.Platform = process.platform
): string {
  if (platform === 'win32') return path.win32.resolve(base, p)
  return path.posix.resolve(base, p.replaceAll('\\', '/'))
}

/** 作業フォルダ（未展開）。項目（実行系のみ）→ ページ → 最上位の順に引き継ぐ */
export function effectiveCwd(project: Project, page?: Page, item?: Item): string | undefined {
  const own = item?.kind === 'exec' ? item.cwd : undefined
  return own ?? page?.cwd ?? project.cwd
}

/** 作業フォルダの絶対パス。書かれていなければ launcherDir */
export function resolveWorkDir(
  cwd: string | undefined,
  launcherDir: string,
  env: VariableContext['env'],
  platform: NodeJS.Platform = process.platform
): { dir: string; missingEnv: string[] } {
  const r = expandVariables(cwd ?? '.', { launcherDir, env })
  return { dir: resolveConfigPath(r.value, launcherDir, platform), missingEnv: r.missingEnv }
}

/** 項目・ページ・最上位の設定から、変数の置き換えに使う値を作る（page・item を省けば最上位の cwd） */
export function variableContext(
  project: Project,
  launcherDir: string,
  env: VariableContext['env'],
  page?: Page,
  item?: Item,
  platform: NodeJS.Platform = process.platform
): VariableContext {
  const workDir = resolveWorkDir(effectiveCwd(project, page, item), launcherDir, env, platform).dir
  return { launcherDir, workDir, env }
}
