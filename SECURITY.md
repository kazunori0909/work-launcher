# Security Policy

## How WorkLauncher treats your settings

WorkLauncher is made for personal and team use. It assumes that you write your own `config.local.yaml`, and that the shared `launcher/` settings come from people you trust, for example settings reviewed in your team's repository.

Commands and scripts in the settings can run anything on your PC. Before you use WorkLauncher with a project, make sure you trust its settings. In practice:

- Command buttons (bat / sh / PowerShell / Python) run as soon as you click them
- `command` in `info.tools` runs in a shell when you open the Info tab
- `open` can open any file, including programs
- `url` buttons and links open only the URL schemes listed in `openSchemes` (default: `http`, `https`, `mailto`). Adding `file` lets them open local and shared files too

Only `scripts` (JavaScript) asks before running, once per project folder. After you allow it, it does not ask again, even if the files change.

Do not use files from people you do not know. Review changes to `launcher/` the way you review code, and take extra care with projects in shared folders that others can write to.

## Network

WorkLauncher never sends anything to the internet on its own. There is no telemetry and no automatic update check. It uses the network only when:

- you check for or download a new version with the button at the top right of the Info tab (GitHub)
- an md / html embed has an image from an `https://` URL and you view that page
- you click a link or a `url` button and it opens in your browser
- you clone or pull in a Git table; with `scm.git.fetch`, it also fetches at that interval while the page is open
- your own commands or scripts use the network

## Verifying a download

The files are not code-signed, but every release comes with `SHA256SUMS.txt` and a build provenance attestation. With them, you can check that a file was built by this repository's workflow:

```bash
gh attestation verify work-launcher-<ver>-win-x64-setup.exe -R kazunori0909/work-launcher
```

## Supported versions

Only the latest release receives security fixes.

## Reporting a vulnerability

Please **do not open a public issue** for security problems.

Report it privately from the repository's **Security** tab → **Report a vulnerability**
(GitHub private vulnerability reporting). Include the steps to reproduce, the affected
version and OS, and what an attacker could do.

This is a personal project, so replies may take some time.

## Scope

WorkLauncher runs the commands written in a project's settings by design
(see [How WorkLauncher treats your settings](#how-worklauncher-treats-your-settings)).
Running commands from a project you chose to open is not a vulnerability. Reports like these are welcome:

- a project runs something **without** the user's action or permission
  (for example, `scripts` running before the trust prompt)
- an embedded markdown / html page escapes its sandbox or reaches the app's internal APIs
- a release file that does not match its attestation or `SHA256SUMS.txt`
