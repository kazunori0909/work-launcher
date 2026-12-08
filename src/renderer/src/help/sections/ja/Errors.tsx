import { t } from '../../../../../core/i18n'
import { Callout, Code, H3, SampleView, Sentences, Table } from '../../parts'
import type { SectionProps } from '../../parts'
import type { Example } from '../../examples'

/** 項目のエラーの見本。赤い枠の文言はアプリと同じものを出す */
const itemError = (): Example => ({
  yaml: `- open: docs/manual.pdf
  label: マニュアル
  icon: book-open
- bat: test.bat
  open: docs/test.md     # 種類キーが2つある
  label: テスト`,
  items: [
    { kind: 'open', path: 'docs/manual.pdf', label: 'マニュアル', icon: 'book-open' },
    { kind: 'error', message: `テスト: ${t().load.manyTypeKeys(['open', 'bat'])}` }
  ]
})

/** ヘルプの章「エラーが出たとき」 */
export function Errors({ platform }: SectionProps): React.JSX.Element {
  return (
    <>
      <p>
        間違いの大きさによって、エラーの出る場所が変わります。まず、どこに出たかを見てください。
      </p>
      <Table
        plain
        head={['出る場所', 'よくある原因', '画面']}
        rows={[
          ['「設定を読み込めませんでした」', 'YAML の書き方', '使えない'],
          ['項目の位置の赤い枠', 'その項目の書き間違い', 'ほかの項目は使える'],
          ['上部の「設定の問題」', '知らないキー・無いアイコン名', 'そのまま使える'],
          ['コンソール', 'コマンドの失敗・開けないファイル', 'そのまま使える']
        ]}
      />

      <H3 id="load-error">設定を読み込めないとき</H3>
      <p>
        ファイル名と行番号が出ます。その行と、1つ上の行を見てください。よくある原因は次の2つです。
      </p>
      <Code lang="yaml">{`title:メイン            # ✗ コロンの後に空白が無い
title: メイン           # ○

- bat: build.bat
   label: ビルド        # ✗ 字下げが上の行とずれている
- bat: build.bat
  label: ビルド         # ○`}</Code>

      <H3 id="item-error">項目の位置に赤い枠が出たとき</H3>
      <p>
        使えないのはその項目だけで、ほかの項目はふだんどおり使えます。よくあるのは、種類キー（
        <code>bat</code>・<code>open</code> など）が無い・2つあるときです。
      </p>
      <SampleView example={itemError()} platform={platform} />

      <H3 id="warnings">「設定の問題」に警告が出たとき</H3>
      <p>
        知らないキーや、無いアイコン名を書いたときです。画面は使えますが、その行は効いていません。
      </p>
      <Code lang="yaml">{`- bat: deploy.bat
  # 知らないキー → ボタンにはファイル名が出る
  lable: デプロイ
  # 無いアイコン → アイコンが出ない
  icon: rockett`}</Code>
      <Sentences>
        Windows で <code>/</code> から始まるパスを書いたときも、ここに警告が出ます。
        書き方は「設定ファイルの編集」の章の「パスの書き方」にあります。
      </Sentences>
      <Callout kind="warning">
        「設定の問題」は畳まれていて目立ちません。ボタンが書いたとおりに出ないときは、開いて確かめてください。
      </Callout>

      <H3 id="command-fails">コマンドが失敗したとき</H3>
      <p>
        コマンドが失敗したときや、ファイルを開けなかったときは、コンソールが開いて理由が出ます。
      </p>
    </>
  )
}
