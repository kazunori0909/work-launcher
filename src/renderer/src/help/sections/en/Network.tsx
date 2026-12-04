/** ヘルプの章「ネットワーク」（英語） */
export function Network(): React.JSX.Element {
  return (
    <>
      <p>
        WorkLauncher never connects to the internet on its own. It sends no usage data (telemetry)
        and does not check for updates automatically. It uses the network only when:
      </p>
      <ul>
        <li>you check for or download an update on the Info page (GitHub)</li>
        <li>
          an embedded md / html page has an <code>https://</code> image and you view that page
        </li>
        <li>
          you click a link or a <code>url</code> button and it opens in the browser
        </li>
        <li>
          you clone or pull in a git table. With <code>scm.git.fetch</code>, it fetches at the set
          interval while that page is open
        </li>
        <li>a command or script written in the settings uses the network</li>
      </ul>
      <p>
        The last two depend on the project&apos;s settings. Ask whoever wrote them where they
        connect.
      </p>
    </>
  )
}
