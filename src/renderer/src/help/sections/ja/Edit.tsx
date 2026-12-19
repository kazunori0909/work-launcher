import { t } from '../../../../../core/i18n'
import { Icon } from '../../../shared/ui/Icon'
import { Callout, Code, H3, OnlyApp, Sentences, Table } from '../../parts'
import type { SectionProps } from '../../parts'

/** ヘルプの章「設定ファイルの編集」 */
export function Edit({ launcherDir, onError }: SectionProps): React.JSX.Element {
  const openFolder = async (): Promise<void> => {
    const r = await window.launcher.openProjectFolder()
    if (r.error) onError(r.error)
  }
  const createLocal = async (): Promise<void> => {
    const r = await window.launcher.createLocalConfig()
    if (r.error) onError(r.error)
  }
  return (
    <>
      <OnlyApp>
        <p>いま開いているランチャーのフォルダはここです。</p>
        <div className="help-row">
          <code>{launcherDir ?? t().help.notOpen}</code>
          {launcherDir && (
            <button className="item" onClick={openFolder}>
              <Icon name="folder-open" />
              フォルダを開く
            </button>
          )}
        </div>
      </OnlyApp>
      <p>
        保存すると、アプリが自動で読み直します。開いているタブや実行中のコマンドは止まりません。
      </p>

      <H3 id="local-settings">自分だけの設定</H3>
      <Sentences>
        自分の PC だけで使いたいボタンは <code>launcher/config.local.yaml</code>{' '}
        に書きます。書き方は <code>config.yaml</code>{' '}
        と同じで、アプリは共通の設定にこのファイルを重ねて読みます。
      </Sentences>
      <Callout kind="warning">
        <code>config.local.yaml</code> は <code>.gitignore</code>{' '}
        に入れてください。入れ忘れてコミットすると、ほかの人の画面にも出ます。
      </Callout>
      {launcherDir && (
        <div className="help-row">
          <button className="item" onClick={createLocal}>
            <Icon name="file-plus" />
            config.local.yaml を作る
          </button>
        </div>
      )}
      <p>重ね方は、書いたものによって変わります。</p>
      <Table
        plain
        head={['ローカルに書いたもの', '結果']}
        rows={[
          ['共通と同じ ID のページ', 'そのページの最後に項目を足す'],
          ['同上に replace: true', 'そのページの項目を丸ごと置き換える'],
          ['共通と同じ id の項目', 'その項目を同じ位置で置き換える'],
          ['新しい ID のページ', '最後にページを足す'],
          ['title・cwd', '上書きする'],
          ['style・scripts', '共通の分の後ろに足す'],
          ['info の tools', '後ろに足す（同じ名前は上書き、hidden: true で出さない）']
        ]}
      />

      <H3 id="pages">ページの追加</H3>
      <p>
        タブは <code>pages</code> に書いた順に並びます。<code>id</code> に使えるのは英数字と{' '}
        <code>-</code>、<code>_</code> です。<code>top</code>{' '}
        のページは、案件を開いたときに最初に出ます。
      </p>
      <p>
        ページが増えて <code>config.yaml</code> が長くなったら、<code>include</code>{' '}
        で別のファイルに分けられます。
      </p>
      <Code lang="yaml">{`# launcher/config.yaml
pages:
  - id: top
    title: メイン
    icon: house
    items: [...]
  - include: launcher/pages/tools.yaml`}</Code>
      <p>
        分けたファイルには1ページ分を書きます。<code>pages</code> の中の1ページと同じ書き方です。
      </p>
      <Code lang="yaml">{`# launcher/pages/tools.yaml
id: tools
title: ツール
cwd: tools        # このページのコマンドを動かすフォルダ
items: [...]`}</Code>
      <Callout kind="tip">
        <code>pages</code> に <code>id: help</code>{' '}
        のページを書くと、その項目がヘルプのいちばん上の章に出ます。章の名前は案件の{' '}
        <code>title</code> です。案件ならではの手順やメモを置く場所に使えます。
      </Callout>

      <H3 id="per-language">言語ごとに書く</H3>
      <p>
        日本語と英語で表示を変えたい文字は、<code>{'{ ja: …, en: … }'}</code>{' '}
        の表で書きます。右上のボタンで選んだ言語の値が出て、表にその言語が無ければ表の最初の値が出ます。文字列で書いたものは、どの言語でもそのまま出ます。訳したいところだけ表にすれば十分です。
      </p>
      <Code lang="yaml">{`- id: top
  title: { ja: メイン, en: Main }
  items:
    - bat: deploy.bat
      label: { ja: デプロイ, en: Deploy }
    - md:
        ja: launcher/notes/setup.md     # 長い本文はファイルを分ける
        en: launcher/notes/setup.en.md`}</Code>
      <p>
        表で書けるのは、ページと案件の <code>title</code>、<code>label</code>、<code>tooltip</code>
        、<code>confirm</code>、<code>heading</code>、<code>group</code> の見出し、選択肢の{' '}
        <code>label</code>、<code>md</code>、<code>html</code> です。関数では <code>ctx.lang</code>{' '}
        で表示の言語（<code>ja</code> か <code>en</code>）がわかります。
      </p>

      <H3 id="cwd">作業フォルダを変える（cwd）</H3>
      <Sentences>
        <code>config.yaml</code> の最上位に <code>cwd</code> を書くと、作業フォルダ（
        <code>{'${workDir}'}</code>）が変わります。ランチャーを案件の外に置くときに使います。
      </Sentences>
      <Code>{`root/
  work-launcher/          ← \${launcherDir}（ランチャーのフォルダ）
    work.launcher
    launcher/
      config.yaml         ← cwd: ../project-hoge
      notes/setup.md
  project-hoge/           ← \${workDir}（作業フォルダ）
    bat/hoge.bat
    docs/spec.xlsx`}</Code>
      <Table
        plain
        head={['書く場所', '起点', '上の例では']}
        rows={[
          ['コマンド（bat・sh など）', '作業フォルダ', 'project-hoge/'],
          ['open・excel・word・powerpoint', '作業フォルダ', 'project-hoge/'],
          ['gallery・sounds', '作業フォルダ', 'project-hoge/'],
          [
            'md・image・style・scripts・include',
            'ランチャーのフォルダ',
            'work-launcher/（変わらない）'
          ],
          ['cwd そのもの', 'ランチャーのフォルダ', 'work-launcher/（変わらない）']
        ]}
      />
      <Code lang="yaml">{`cwd: ../project-hoge
pages:
  - id: main
    items:
      - bat: bat\\hoge.bat              # project-hoge/bat/hoge.bat
      - excel: docs/spec.xlsx          # project-hoge/docs/spec.xlsx
      - md: launcher/notes/setup.md    # work-launcher/launcher/notes/setup.md
      - open: \${launcherDir}/launcher  # ランチャーの中を開くときは明示する`}</Code>
      <p>
        <code>cwd</code> を書かなければ、2つは同じフォルダなので違いはありません。ページや項目に{' '}
        <code>cwd</code> を書くと、そこではそちらが作業フォルダになります。
      </p>

      <H3 id="paths">パスの書き方</H3>
      <p>
        相対パスは、上の表の「起点」のフォルダからのパスです。区切りは <code>/</code> と{' '}
        <code>\</code> のどちらでも書けます。
      </p>
      <Table
        head={['書き方', '指す所']}
        rows={[
          ['docs/spec.xlsx', '起点からの相対パス（./docs/spec.xlsx も同じ）'],
          ['${workDir}/docs', '変数のフォルダから（「変数」の章）'],
          ['C:\\share\\spec.xlsx', 'Windows の絶対パス'],
          ['\\\\server\\share', 'Windows の共有フォルダ'],
          ['/Volumes/share/spec.xlsx', 'Mac の絶対パス']
        ]}
      />
      <Callout kind="note">
        Windows では、<code>/</code> か <code>\</code> で始めると、いまのドライブの直下を指します。
        このときは「設定の問題」に警告が出ます。相対パスにするなら、先頭の <code>/</code>{' '}
        を外してください。
      </Callout>
      <p>
        md・html の中の画像だけは別で、<code>/</code>{' '}
        で始めるとランチャーのフォルダが起点になります。
      </p>
    </>
  )
}
