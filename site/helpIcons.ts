import { readFileSync } from 'node:fs'
import { icons } from 'lucide-react'
import { iconKey, lookupIcon } from '../src/renderer/src/shared/iconNames'

// Web サイトに入れるアイコンを、ヘルプと体験ページのソースから拾う（全部入れると JS が大きいため）。
// 拾い漏れが無いかは helpIcons.test.ts で、見本のデータと突き合わせて確かめる

const root = new URL('../', import.meta.url)
const read = (path: string): string => readFileSync(new URL(path, root), 'utf-8')

/** ソースに出てくるアイコン名（見本の icon・既定のアイコン） */
export function helpIconNames(): string[] {
  const names = new Set<string>()
  for (const file of [
    'src/renderer/src/help/examples.ts',
    'src/renderer/src/help/examples.en.ts',
    'site/src/try/demo.ts',
    'site/src/components/TryLauncher.tsx',
    'src/renderer/src/features/git/GitTable.tsx'
  ]) {
    // 見本の YAML は icon: hammer、TS は icon: 'hammer' と書く
    for (const m of read(file).matchAll(/icon: '?([a-z0-9-]+)'?/g)) names.add(m[1])
  }
  // 体験ページで描く画面の部品（<Icon name="…"> と name={… ? '…' : '…'}）
  for (const file of [
    'src/renderer/src/features/info/InfoPage.tsx',
    'src/renderer/src/features/update/UpdateBar.tsx',
    'src/renderer/src/features/page/PageView.tsx',
    'src/renderer/src/features/git/GitTable.tsx',
    'src/renderer/src/features/git/GitLogDialog.tsx',
    'src/renderer/src/features/media/GalleryView.tsx',
    'src/renderer/src/features/media/Lightbox.tsx',
    'src/renderer/src/features/media/SoundsView.tsx',
    'site/src/components/TryLauncher.tsx',
    'site/src/components/DocLinks.tsx'
  ]) {
    for (const m of read(file).matchAll(/<Icon name=(?:"([a-z0-9-]+)"|\{([^}]*)\})/g)) {
      if (m[1]) names.add(m[1])
      for (const q of (m[2] ?? '').matchAll(/'([a-z0-9-]+)'/g)) names.add(q[1])
    }
  }
  // git の表の行のボタン（button(文言, 'アイコン', …)）と、scm.open の既定のアイコン
  const git = read('src/renderer/src/features/git/GitTable.tsx')
  for (const m of git.matchAll(/button\(\s*[^,]+,\s*'([a-z0-9-]+)'/g)) names.add(m[1])
  for (const m of git.matchAll(/icon \?\? '([a-z0-9-]+)'/g)) names.add(m[1])
  const items = read('src/core/page/items.ts')
  const body = items.slice(
    items.indexOf('export function defaultIcon'),
    items.indexOf('function looksLikeFile')
  )
  for (const m of body.matchAll(/'([a-z][a-z0-9-]*)'/g)) names.add(m[1])
  // アラートの見出しのアイコン（ALERT_ICONS）
  const alert = read('src/core/embed/alert.ts')
  const icons = alert.slice(
    alert.indexOf('ALERT_ICONS'),
    alert.indexOf('}', alert.indexOf('ALERT_ICONS'))
  )
  for (const m of icons.matchAll(/: '([a-z][a-z0-9-]*)'/g)) names.add(m[1])
  return [...names]
}

/** 拾った名前を Lucide の書き出し名にする（無い名前は落とす） */
export function helpIconKeys(): string[] {
  const keys = new Set<string>()
  for (const name of helpIconNames()) {
    const icon = lookupIcon(icons, name)
    const key = Object.keys(icons).find((k) => icons[k as keyof typeof icons] === icon)
    if (key) keys.add(key)
    else if (icons[iconKey(name) as keyof typeof icons]) keys.add(iconKey(name))
  }
  return [...keys].sort()
}
