import { Callout, Code, H3, Table } from '../../parts'

/** ヘルプの章「git のリポジトリ」 */
export function Git(): React.JSX.Element {
  return (
    <>
      <p>
        案件で使う git
        のリポジトリをテーブルに並べ、クローン・pull・ブランチの切り替えをボタンで行います。
        1行に1つのリポジトリを出し、いまのブランチと状態（変更の数・未送信と未取得のコミット数）を表示します。
      </p>
      <Code lang="yaml">{`- git: リポジトリ # テーブルの見出し（省略できる）
  repos:
    - url: https://github.com/org/backend.git
    - url: git@github.com:org/frontend.git
      dir: web
      branch: develop
      label: 画面`}</Code>
      <Table
        head={['キー', '内容']}
        rows={[
          ['url', 'クローン元。https・ssh のどちらでもよい（必須）'],
          ['dir', 'クローンする先のフォルダ名（省略時は URL の最後から .git を除いた名前）'],
          ['branch', '初めてクローンするときのブランチ（省略時はサーバーの既定）'],
          ['label', 'テーブルに出す名前（省略時はフォルダ名）']
        ]}
      />
      <Callout kind="warning">
        クローンや pull でパスワードを聞かれる設定だと、入力を待たずに失敗します。 先に PC の git
        で認証できるようにしておいてください（Credential Manager・ssh の鍵など）。
      </Callout>

      <H3 id="clone-dir">クローンする先</H3>
      <p>
        クローンする先の親フォルダは、最上位の <code>scm.root</code>{' '}
        で案件に1つ決めます。相対パスは作業フォルダ（最上位の <code>cwd</code>
        ）が起点で、省略時は <code>..</code>（作業フォルダと並べる）です。 人ごとに変えたいときは、
        <code>config.local.yaml</code> に <code>scm.root</code> だけを書きます。
      </p>
      <Code lang="yaml">{`# launcher/config.yaml
scm:
  root: ..
  git:
    fetch: 300 # 開いている間、サーバーの状態を取りに行く間隔（秒）`}</Code>
      <Table
        head={['キー', '内容']}
        rows={[
          ['root', 'クローンする先の親フォルダ（省略時は ..）'],
          ['git.fetch', 'サーバーの状態を取りに行く間隔（秒）。省略時は 0（取りに行かない）'],
          ['open', '「…」の一覧に足すコマンド（下記）']
        ]}
      />
      <p>
        手元の状態は、開いている間は10秒ごとに取り直します。サーバーの状態は、見出しの横の「状態を取り直す」を押したときと、
        <code>git.fetch</code> の間隔で取りに行きます。
      </p>

      <H3 id="actions">操作</H3>
      <p>
        行には pull・フォルダ・ターミナル（未取得ならクローン）を出し、ほかは「…」の一覧に入れます。
      </p>
      <Table
        plain
        head={['操作', '内容']}
        rows={[
          ['クローン', 'フォルダが無いときだけ。親フォルダが無ければ作る'],
          ['pull', 'git pull'],
          ['ブランチ', '押すと手元のブランチの一覧を出し、選ぶと切り替える'],
          ['フォルダ・ターミナル', 'エクスプローラー（Finder）・ターミナルで開く'],
          ['変更を元に戻す', '手元の変更と、手元だけのコミットを捨てて、サーバーの状態に戻す'],
          [
            '新しいファイルも消して元に戻す',
            '上に加えて、新しく作ったファイルも消す（.gitignore に書いたファイルは残す）'
          ],
          [
            '履歴を見る',
            'いまのブランチの直近30件を、分岐の図つきで出す。「全ブランチ」に入れると、ほかのブランチのコミットも混ぜる'
          ],
          ['GitHub で開く', 'クローン元のページをブラウザで開く']
        ]}
      />
      <p>
        クローン・pull・戻す・ブランチの切り替えは、コンソールに出力を出します。戻す2つは、確認してから動かします。
      </p>

      <H3 id="scm-open">「…」の一覧にコマンドを足す</H3>
      <p>
        <code>scm.open</code>{' '}
        に書いたコマンドを、「…」の一覧に足せます。コマンドはそのリポジトリのフォルダで動きます。
        書き方は実行のボタンと同じ <code>sh</code>・<code>bat</code>・<code>powershell</code>・
        <code>python</code> で、成功したときはコンソールに出しません。
      </p>
      <Code lang="yaml">{`scm:
  open:
    - label: VS Code で開く
      icon: code
      sh: command -v code >/dev/null && code . || open -a "Visual Studio Code" .
      bat: code .`}</Code>
      <p>
        <code>config.local.yaml</code>{' '}
        にも書けます。案件の分は置き換えず、その後ろに足すので、自分だけが使うツールを足すのに使えます。
      </p>
    </>
  )
}
