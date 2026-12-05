import type { LauncherApi } from '../core/ipc/contract'

declare global {
  interface Window {
    launcher: LauncherApi
  }
}
