# WorkLauncher

English | [日本語](README.ja.md)

WorkLauncher is a desktop app that puts the commands, documents and URLs you use for a project behind buttons. It runs on Windows and macOS.

**[Docs](https://kazunori0909.github.io/work-launcher/en/)** ・ **[Try it in your browser](https://kazunori0909.github.io/work-launcher/en/try/)** ・ **[Download](../../releases)**

<img src="docs/images/sample.png" alt="The sample project after running a Python button" width="640">

## Features

- Put a YAML file in your project's repository, and its pages and buttons appear
- Run bat / sh / PowerShell / Python scripts with one click and see the output
- Write search and issue-form URLs without encoding them by hand
- List your project's Git repositories in a table, and clone, pull or view history with a click
- See your PC's details (OS, CPU, tool versions, Windows registry values and more) on one screen, and copy them as text
- Switch the screens and help between English and Japanese, and between light and dark

## How it works

Put these files in your project's repository:

```
my-project/
  work.launcher        # an empty file; double-click it to start
  launcher/
    config.yaml        # pages and buttons, shared with your team
    config.local.yaml  # buttons only you need (optional)
```

A minimal `config.yaml`:

```yaml
pages:
  - id: main
    title: Main
    items:
      - url: https://example.com/wiki
        label: Team wiki
```

Double-click `work.launcher`, and WorkLauncher starts with that project's buttons. Edit `config.yaml` and save, and the window updates right away. The Help tab in the app explains every setting with live examples, and so does the [website](https://kazunori0909.github.io/work-launcher/en/docs/start/).

## What you can do

The screens here come from the sample project ([examples/sample](examples/sample)) that ships with each release.

### Buttons

Open URLs, folders and Office files, or call your own JavaScript functions. Group buttons in frames, and add choices (`select` / `radio` / `checkbox`) that other buttons can use.

<img src="docs/images/main.png" alt="The main page" width="640">

```yaml
items:
  - open: docs # a folder or file
    label: Docs folder
    icon: folder-open # icons are lucide names
  - group: Docs
    items:
      - excel: docs/Sample spec.xlsx
        readonly: true
```

→ [Adding buttons](https://kazunori0909.github.io/work-launcher/en/docs/items/)

### Scripts

The screenshot at the top shows a Python button after a click. The output streams into the console, followed by the exit code. With both `sh` and `bat` on one button, macOS runs sh and Windows runs bat.

```yaml
items:
  - python: print("Hello from Python")
    label: Python
  - sh: ls
    bat: dir /b
    label: List files
```

→ [Adding buttons](https://kazunori0909.github.io/work-launcher/en/docs/items/) ・ [Console colors](https://kazunori0909.github.io/work-launcher/en/docs/console/)

### URL parameters

Values under `params` are URL-encoded for you. Write them as they are: spaces, symbols, non-ASCII text and line breaks included. This also turns an issue form into a template button, and `${select:ID}` fills in a value picked on the page.

```yaml
items:
  - url: https://github.com/OWNER/REPO/issues/new
    label: Report a bug
    params:
      title: '[Bug] '
      body: |
        Target: ${select:target}
        Steps to reproduce:
```

→ [Variables](https://kazunori0909.github.io/work-launcher/en/docs/variables/)

### Git repositories

List the repositories your project uses, with each one's branch and state. Clone, pull, switch branches, and open the folder or a terminal with one click. The … menu has undo changes, show history and more.

<img src="docs/images/git-menu.png" alt="The More actions menu of the Git table" width="640">

<img src="docs/images/git-log.png" alt="A repository's history" width="640">

```yaml
items:
  - git: Repositories
    repos:
      - url: https://github.com/octocat/Hello-World.git
      - url: https://github.com/octocat/Spoon-Knife.git
        dir: spoon # folder to clone into
```

→ [Git repositories](https://kazunori0909.github.io/work-launcher/en/docs/git/)

### Info page

See your PC's details on one screen, and copy them as text. Use it to share your environment when asking for help, or to check that a new member's PC is ready.

<img src="docs/images/info.png" alt="The Info page (personal details masked)" width="640">

```yaml
info:
  env: [PATH, JAVA_HOME]
  tools: [git, node, python] # built-in tools; add your own with a command
  registry: # Windows only
    - HKLM\SYSTEM\CurrentControlSet\Control\FileSystem\LongPathsEnabled
```

→ [Info page](https://kazunori0909.github.io/work-launcher/en/docs/info/)

## Install

Download the file for your system from the [Releases](../../releases) page.

| File                                              | For                          |
| ------------------------------------------------- | ---------------------------- |
| `work-launcher-<ver>-win-x64-setup.exe`           | Windows installer            |
| `work-launcher-<ver>-win-x64-portable.exe`        | Windows, no install          |
| `work-launcher-<ver>-mac-apple-silicon-arm64.dmg` | Mac with Apple Silicon (M1+) |
| `work-launcher-<ver>-mac-intel-x64.dmg`           | Mac with Intel               |
| `work-launcher-sample-<ver>.zip`                  | A sample project to try      |

To check which Mac you have, open "Apple menu > About This Mac": "Chip: Apple M…" means Apple Silicon, and "Processor: … Intel …" means Intel.

To try the sample, unzip it and double-click `sample/work.launcher`. With the portable version, put the exe in the same folder as `work.launcher` and run the exe. You can also open a project from "File > Open Project…" (Cmd+O / Ctrl+O).

The apps are not code-signed, so the OS shows a warning the first time you run them:

- Windows: when "Windows protected your PC" appears, click "More info", then "Run anyway"
- macOS: when "Apple could not verify…" appears, open "System Settings > Privacy & Security", scroll down, and click "Open Anyway" for WorkLauncher (only the first time)

To check that a file was built by this repository, see [Verifying a download](SECURITY.md#verifying-a-download).

## Security

Commands and scripts in a project's settings can run anything on your PC, so use WorkLauncher only with settings you trust, and review changes to `launcher/` the way you review code. WorkLauncher sends nothing to the internet on its own: no telemetry, no automatic update check.

→ [SECURITY.md](SECURITY.md) ・ [Security and privacy](https://kazunori0909.github.io/work-launcher/en/docs/security/)

## Development

You need Node.js 26. The version is pinned in `mise.toml` for [mise](https://mise.jdx.dev/).

```bash
npm install
npm run dev     # opens examples/sample
npm test
npm run build
```

## License

[MIT](LICENSE). The licenses of the libraries bundled in the app are listed under "Help > Licenses" in the app.
