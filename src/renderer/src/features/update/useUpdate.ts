import { useEffect, useState } from 'react'
import type { UpdateView } from '../../../../core/update/update'

/** アプリのアップデートの状態。どのウィンドウで確かめても、すべてのウィンドウに届く */
export function useUpdate(): UpdateView | undefined {
  const [view, setView] = useState<UpdateView>()
  useEffect(() => {
    const off = window.launcher.onUpdateChanged(setView)
    void window.launcher.getUpdate().then(setView)
    return off
  }, [])
  return view
}
