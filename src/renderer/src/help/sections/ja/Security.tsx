import { Icon } from '../../../shared/ui/Icon'
import { Code, H3, OnlyApp, Sentences } from '../../parts'
import type { SectionProps } from '../../parts'

/** ヘルプの章「セキュリティと個人情報」 */
export function Security({ platform }: SectionProps): React.JSX.Element {
  // 保存フォルダは OS で場所が違うので、いまの OS の分だけボタンを出す（Linux は配っていないので出さない）
  const labels: Partial<Record<string, string>> = {
    darwin: 'Finder で表示',
    win32: 'エクスプローラーで表示'
  }
  const showLabel = labels[platform]

  return (
    <>
      <H3 id="trust">案件の設定を信頼する</H3>
      <p>
        案件の設定に書いたコマンドやスクリプトは、あなたの PC
        の上で何でも実行できます。信頼できる人が書いた設定（たとえば、チームのリポジトリでレビューを通したもの）だけを使ってください。知らない人から受け取った案件は開かないでください。
      </p>
      <ul>
        <li>コマンドのボタンは、押すとすぐに実行します</li>
        <li>
          Info ページを開くと、<code>info.tools</code> の <code>command</code> を実行します
        </li>
        <Sentences as="li">
          <code>scripts</code>
          （JavaScript）は、動かす前に案件フォルダごとに1回確かめます。一度許可すると、あとでファイルが変わっても聞き直しません
        </Sentences>
        <Sentences as="li">
          <code>url</code> とリンクが開くのは、<code>openSchemes</code> に並べたスキームの URL
          だけです。既定は <code>http</code>・<code>https</code>・<code>mailto</code> です
        </Sentences>
      </ul>
      <p>
        md・html
        の埋め込みは、アプリの機能に触れられない場所で表示します。新しいウィンドウを開いたり、カメラなどの権限を使ったりすることもできません。
      </p>

      <H3 id="personal-info">個人情報</H3>
      <p>
        WorkLauncher はアカウントを使わず、集めた情報をどこにも送りません。PC
        に残すのは、次のものだけです。
      </p>
      <ul>
        <li>最近開いた案件と、scripts を許可した案件のフォルダ</li>
        <li>表示の言語とテーマ</li>
        <li>選択肢で最後に選んだ値</li>
      </ul>
      <p>
        置き場所は次のフォルダです。アンインストールしても残るので、消したいときはこのフォルダを消してください。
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
        Info ページには、コンピュータ名・ユーザー名・IP
        アドレスなどを出します。画面に出すだけで、送りません。「テキストでコピー」で貼り付けるときは、相手に見せてよい情報か確かめてください。
      </p>

      <H3 id="signing">署名とハッシュ値</H3>
      <p>
        アプリには署名がないので、初めて起動するときに OS が警告を出します。代わりに、どの Release
        にも <code>SHA256SUMS.txt</code>{' '}
        とビルド元の証明（attestation）を付けています。アプリからのアップデートでも、ダウンロードしたファイルをハッシュ値と照らしてから開きます。
      </p>

      <H3 id="report">問題を見つけたとき</H3>
      <p>
        セキュリティの問題は、公開の Issue には書かないでください。GitHub のリポジトリの Security
        タブの「Report a vulnerability」から知らせてください。
      </p>
    </>
  )
}
