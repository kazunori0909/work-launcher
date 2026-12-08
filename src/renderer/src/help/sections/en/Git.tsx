import { Callout, Code, H3, Table } from '../../parts'

/** ヘルプの章「git のリポジトリ」（英語） */
export function Git(): React.JSX.Element {
  return (
    <>
      <p>
        Lists the project&apos;s git repositories in a table, with buttons to clone, pull and switch
        branches. Each row shows one repository with its current branch and status (changed files,
        commits not pushed and commits not pulled).
      </p>
      <Code lang="yaml">{`- git: Repositories # table heading (optional)
  repos:
    - url: https://github.com/org/backend.git
    - url: git@github.com:org/frontend.git
      dir: web
      branch: develop
      label: Frontend`}</Code>
      <Table
        head={['Key', 'Description']}
        rows={[
          ['url', 'Where to clone from. https or ssh (required)'],
          ['dir', 'Folder to clone into (default: the end of the URL without .git)'],
          ['branch', 'Branch for the first clone (default: the server default)'],
          ['label', 'Name shown in the table (default: the folder name)']
        ]}
      />
      <Callout kind="warning">
        If git asks for a password when cloning or pulling, the command fails instead of waiting.
        Set up authentication in git on your PC first (Credential Manager, an ssh key, etc.).
      </Callout>

      <H3 id="clone-dir">Where to clone</H3>
      <p>
        The parent folder for clones is set once per project with the top-level{' '}
        <code>scm.root</code>. A relative path starts from the working folder (the top-level{' '}
        <code>cwd</code>); the default is <code>..</code> (next to the working folder). To change it
        for yourself only, write just <code>scm.root</code> in <code>config.local.yaml</code>.
      </p>
      <Code lang="yaml">{`# launcher/config.yaml
scm:
  root: ..
  git:
    fetch: 300 # how often to check the server while open (seconds)`}</Code>
      <Table
        head={['Key', 'Description']}
        rows={[
          ['root', 'Parent folder for clones (default: ..)'],
          ['git.fetch', 'How often to check the server (seconds). Default 0 (never)'],
          ['open', 'Commands to add to the "…" menu (below)']
        ]}
      />
      <p>
        The local status is refreshed every 10 seconds while the page is open. The server is checked
        when you press &quot;Refresh status&quot; next to the heading, and every{' '}
        <code>git.fetch</code> seconds.
      </p>

      <H3 id="actions">Actions</H3>
      <p>
        Each row has pull, folder and terminal (clone if not cloned yet). The rest are in the
        &quot;…&quot; menu.
      </p>
      <Table
        plain
        head={['Action', 'Description']}
        rows={[
          ['Clone', 'Only when the folder is missing. Creates the parent folder if needed'],
          ['Pull', 'git pull'],
          ['Branch', 'Lists the local branches; pick one to switch'],
          ['Folder / terminal', 'Opens Explorer (Finder) or a terminal'],
          ['Undo changes', 'Drops local changes and local-only commits to match the server'],
          [
            'Undo changes and delete new files',
            'Also deletes new files (files listed in .gitignore are kept)'
          ],
          [
            'Show history',
            'The last 30 commits of the current branch, with a branch graph. Check "All branches" to include commits on other branches'
          ],
          ['Open in GitHub', 'Opens the repository page in the browser']
        ]}
      />
      <p>
        Clone, pull, undo and branch switching show their output in the console. Both undo actions
        ask before running.
      </p>

      <H3 id="scm-open">Add commands to the &quot;…&quot; menu</H3>
      <p>
        Commands written in <code>scm.open</code> are added to the &quot;…&quot; menu and run in the
        repository folder. Write them like run buttons, with <code>sh</code>, <code>bat</code>,{' '}
        <code>powershell</code> or <code>python</code>. Nothing is shown in the console when they
        succeed.
      </p>
      <Code lang="yaml">{`scm:
  open:
    - label: Open in VS Code
      icon: code
      sh: command -v code >/dev/null && code . || open -a "Visual Studio Code" .
      bat: code .`}</Code>
      <p>
        You can also write them in <code>config.local.yaml</code>. They are added after the
        project&apos;s commands instead of replacing them, so you can add tools only you use.
      </p>
    </>
  )
}
