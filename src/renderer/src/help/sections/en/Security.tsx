import { Icon } from '../../../shared/ui/Icon'
import { Code, H3, OnlyApp } from '../../parts'
import type { SectionProps } from '../../parts'

/** ヘルプの章「セキュリティと個人情報」（英語） */
export function Security({ platform }: SectionProps): React.JSX.Element {
  // 保存フォルダは OS で場所が違うので、いまの OS の分だけボタンを出す（Linux は配っていないので出さない）
  const labels: Partial<Record<string, string>> = {
    darwin: 'Show in Finder',
    win32: 'Show in File Explorer'
  }
  const showLabel = labels[platform]

  return (
    <>
      <H3 id="trust">Trust the project&apos;s settings</H3>
      <p>
        Commands and scripts written in a project&apos;s settings can do anything on your PC. Use
        only settings written by people you trust (for example, reviewed in your team&apos;s
        repository). Do not open projects you received from strangers.
      </p>
      <ul>
        <li>Command buttons run as soon as you click them</li>
        <li>
          Opening the Info page runs the <code>command</code> of <code>info.tools</code>
        </li>
        <li>
          <code>scripts</code> (JavaScript) ask once per project folder before running. Once
          allowed, they are not asked again even if the files change
        </li>
        <li>
          <code>url</code> and links open only URLs with a scheme listed in <code>openSchemes</code>
          . By default these are <code>http</code>, <code>https</code>, and <code>mailto</code>
        </li>
      </ul>
      <p>
        Embedded md / html pages are shown where they cannot reach the app&apos;s features. They
        cannot open new windows or use permissions such as the camera.
      </p>

      <H3 id="personal-info">Personal information</H3>
      <p>
        WorkLauncher uses no accounts and sends what it collects nowhere. It keeps only the
        following on your PC:
      </p>
      <ul>
        <li>recently opened projects, and the project folders whose scripts you allowed</li>
        <li>the display language and theme</li>
        <li>the last value chosen in each selection</li>
      </ul>
      <p>
        They are kept in the folder below. It remains after uninstalling, so delete it if you want
        them gone.
      </p>
      <Code>{`Windows: %APPDATA%\\work-launcher
Mac:     ~/Library/Application Support/work-launcher`}</Code>
      {showLabel && (
        <OnlyApp>
          <div className="help-row">
            <button className="item" onClick={() => window.launcher.showDataFolder()}>
              <Icon name="folder-open" />
              {showLabel}
            </button>
          </div>
        </OnlyApp>
      )}
      <p>
        The Info page shows the computer name, user name, IP address, and so on. They are only shown
        on screen, not sent. When you paste them with &quot;Copy as text&quot;, check that they are
        fine to share.
      </p>

      <H3 id="signing">Signing and checksums</H3>
      <p>
        The app is not signed, so the OS shows a warning on first launch. Instead, every Release
        comes with <code>SHA256SUMS.txt</code> and a build provenance attestation. Updates from the
        app are also checked against the hash before they are opened.
      </p>

      <H3 id="report">If you find a problem</H3>
      <p>
        Do not post security problems in a public issue. Report them from the Security tab of the
        GitHub repository → &quot;Report a vulnerability&quot;.
      </p>
    </>
  )
}
