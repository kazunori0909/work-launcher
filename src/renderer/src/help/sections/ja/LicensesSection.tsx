import { AppLicense, LicenseList } from '../../Licenses'
import { H3, OnlyApp } from '../../parts'

/** ヘルプの章「ライセンス」 */
export function LicensesSection(): React.JSX.Element {
  return (
    <>
      <p>WorkLauncher は MIT ライセンスで配布しています。</p>
      <AppLicense />

      <H3 id="software">使っているソフトウェア</H3>
      <p>
        WorkLauncher は Electron の上で動いていて、Electron には Chromium と Node.js
        が入っています。Electron と Chromium のライセンス文は、アプリに同梱した{' '}
        <code>LICENSE.electron.txt</code> と <code>LICENSES.chromium.html</code> にあります。
      </p>
      <OnlyApp>
        <p>ほかに使っているライブラリを並べました。名前を押すと、ライセンスの本文が開きます。</p>
      </OnlyApp>
      <LicenseList />
    </>
  )
}
