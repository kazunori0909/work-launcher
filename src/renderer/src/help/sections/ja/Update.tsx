import { Callout, Table } from '../../parts'

/** ヘルプの章「アップデート」 */
export function Update(): React.JSX.Element {
  return (
    <>
      <p>
        新しいバージョンが出たかは、Info
        ページの右上で確かめます。アプリが自分から確かめることはありません。
      </p>
      <p>
        「WorkLauncher
        0.6.0」のようにいまのバージョンが出ていて、その右の矢印のボタンを押すと、GitHub
        に最新のバージョンを問い合わせます。新しいものがあれば「0.7.0
        があります」と出ます。この文言を押すと、変更内容（Release のページ）が開きます。
      </p>
      <p>右のダウンロードのボタンを押すと、使っている配布物に合わせて次のように動きます。</p>
      <Table
        plain
        head={['配布物', '動き']}
        rows={[
          [
            'Windows（インストール版）',
            <ol key="install">
              <li>インストーラーをダウンロードする</li>
              <li>確認のあと、WorkLauncher を終了する</li>
              <li>インストーラーを起動する</li>
            </ol>
          ],
          [
            'Windows（ポータブル版）',
            <ol key="portable">
              <li>Release のページを開く</li>
              <li>新しい exe をダウンロードする（自分で）</li>
              <li>古い exe と置き換える（自分で）</li>
            </ol>
          ],
          [
            'Mac',
            <ol key="mac">
              <li>CPU に合う dmg をダウンロードする</li>
              <li>確認のあと、WorkLauncher を終了する</li>
              <li>dmg を開く</li>
              <li>「アプリケーション」へドラッグする（自分で）</li>
            </ol>
          ]
        ]}
      />
      <p>
        確認でキャンセルすると、WorkLauncher
        は終了せず、ダウンロードしたファイルのフォルダを開きます。都合のよいときに自分で開いてください。
      </p>
      <p>
        ダウンロードしたファイルは、GitHub が公開している SHA-256
        のハッシュ値と照らしてから開きます。一致しないときは開かずに消します。
      </p>
      <Callout kind="tip">
        Mac では、ウィンドウを閉じても WorkLauncher は終了しません。自分で置き換えるときは、⌘Q
        で終了してからドラッグしてください。
      </Callout>
    </>
  )
}
