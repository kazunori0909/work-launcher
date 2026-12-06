import { t } from '../../../../../core/i18n'
import { Callout, Code, SampleView, Table } from '../../parts'
import type { SectionProps } from '../../parts'
import type { Example } from '../../examples'

/** 項目のエラーの見本（英語）。赤い枠の文言はアプリと同じものを出す */
const itemError = (): Example => ({
  yaml: `- open: docs/manual.pdf
  label: Manual
  icon: book-open
- bat: test.bat
  open: docs/test.md     # two type keys
  label: Test`,
  items: [
    { kind: 'open', path: 'docs/manual.pdf', label: 'Manual', icon: 'book-open' },
    { kind: 'error', message: `Test: ${t().load.manyTypeKeys(['open', 'bat'])}` }
  ]
})

/** ヘルプの章「エラーが出たとき」（英語） */
export function Errors({ platform }: SectionProps): React.JSX.Element {
  return (
    <>
      <p>
        Where an error appears depends on how big the mistake is. Start by checking where it
        appeared.
      </p>
      <Table
        plain
        head={['Where it appears', 'Common cause', 'The window']}
        rows={[
          ['"Could not load the settings"', 'YAML syntax', 'Not usable'],
          ['A red box in place of an item', 'A mistake in that item', 'Other items work'],
          ['"Settings problems" at the top', 'Unknown keys, missing icon names', 'Works as is'],
          ['The console', 'A failed command, a file that cannot open', 'Works as is']
        ]}
      />

      <h3>When the settings cannot be loaded</h3>
      <p>
        The file name and line number are shown. Check that line and the line above it. The two
        common causes are below.
      </p>
      <Code lang="yaml">{`title:Main              # ✗ no space after the colon
title: Main             # ✓

- bat: build.bat
   label: Build         # ✗ indented differently from the line above
- bat: build.bat
  label: Build          # ✓`}</Code>

      <h3>When a red box appears in place of an item</h3>
      <p>
        Only that item is unusable; the other items work as usual. This usually means the type key (
        <code>bat</code>, <code>open</code>, ...) is missing or there are two of them.
      </p>
      <SampleView example={itemError()} platform={platform} />

      <h3>When &quot;Settings problems&quot; shows a warning</h3>
      <p>
        This happens with unknown keys and icon names that do not exist. The window still works, but
        those lines have no effect.
      </p>
      <Code lang="yaml">{`- bat: deploy.bat
  # unknown key → the button shows the file name
  lable: Deploy
  # missing icon → no icon is shown
  icon: rockett`}</Code>
      <p>
        A path starting with <code>/</code> on Windows also shows a warning here (see &quot;Writing
        paths&quot; in &quot;Editing the settings&quot;).
      </p>
      <Callout kind="warning">
        &quot;Settings problems&quot; is collapsed and easy to miss. If a button does not look the
        way you wrote it, open it and check.
      </Callout>

      <h3>When a command fails</h3>
      <p>
        When a command fails or a file cannot be opened, the console opens and shows the reason.
      </p>
    </>
  )
}
