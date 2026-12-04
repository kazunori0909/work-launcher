import { Callout, Table } from '../../parts'

/** ヘルプの章「アップデート」（英語） */
export function Update(): React.JSX.Element {
  return (
    <>
      <p>
        Check for a new version at the top right of the Info page. The app never checks on its own.
      </p>
      <p>
        The current version is shown, such as &quot;WorkLauncher 0.6.0&quot;. Click the arrow button
        next to it to ask GitHub for the latest version. If there is a newer one, &quot;0.7.0
        available&quot; appears. Click that text to see what changed (the Release page).
      </p>
      <p>The download button next to it works as follows, depending on what you installed.</p>
      <Table
        plain
        head={['Package', 'What happens']}
        rows={[
          [
            'Windows (installer)',
            'Downloads the installer. After you confirm, quits WorkLauncher and starts the installer'
          ],
          [
            'Windows (portable)',
            'Opens the Release page. Download the new exe and replace the old one'
          ],
          [
            'Mac',
            'Downloads the dmg for your CPU. After you confirm, quits WorkLauncher and opens the dmg. In the window that opens, drag WorkLauncher to the Applications folder'
          ]
        ]}
      />
      <p>
        If you cancel the confirmation, WorkLauncher keeps running and opens the folder with the
        downloaded file. Open it yourself when it suits you.
      </p>
      <p>
        The downloaded file is checked against the SHA-256 hash that GitHub publishes before it is
        opened. If they do not match, the file is deleted instead.
      </p>
      <Callout kind="tip">
        On Mac, closing the window does not quit WorkLauncher. If you replace it yourself, quit it
        with ⌘Q before dragging.
      </Callout>
    </>
  )
}
