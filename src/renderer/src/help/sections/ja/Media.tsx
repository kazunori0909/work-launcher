import { CheatSheet, Code, Fold, Table } from '../../parts'
import type { SectionProps } from '../../parts'
import { MEDIA_CHEATS } from '../../examples'

/** ヘルプの章「メディア」（画像・ギャラリー・サウンドギャラリー） */
export function Media({ platform }: SectionProps): React.JSX.Element {
  return (
    <>
      <h3>早見表</h3>
      <CheatSheet cheats={MEDIA_CHEATS} platform={platform} />

      <h3>画像（image）</h3>
      <p>
        画像を出します。押すと、ウィンドウの中に大きく出します（閉じるボタン・Esc・背景を押すと閉じる）。
      </p>
      <Code lang="yaml">{`- image: launcher/img/構成図.png
  width: 50%      # 数値なら px（width: 300）、% はページの幅に対する割合
  label: 構成図    # 画像を読めないときの代わりの文字（省略可）
- image: launcher/img/logo.svg
  width: 96
  zoom: false     # 押しても大きくしない`}</Code>
      <p>
        ほかの項目と同じく横に並びます。<code>width: 50%</code>{' '}
        を2つ書けば、ちょうど1行に並びます。width を省くと画像の大きさのまま出します。出せる画像は
        md と同じで、ランチャーのフォルダの中のファイルと <code>https</code> の URL です。
      </p>

      <h3>ギャラリー（gallery）</h3>
      <p>
        フォルダを書くと、中の画像と動画をタイルにして並べます。押すとウィンドウの中に大きく出し、 ←
        → で前後に送れます。動画はその場で再生します。
      </p>
      <Code lang="yaml">{`- gallery: docs/screenshots   # 相対パスは作業フォルダから。C:\\… などの絶対パスも書ける
  layout: justified           # 並べ方（下の表）
  size: 200                   # タイルの幅（px。既定は 160）。justified では行の高さ
  aspect: 16/9                # grid のタイルの比率（既定は 1/1）
  caption: false              # ファイル名を出さない（既定は true）
  sort: date                  # 新しい順（既定は name: 名前の順）
  subfolders: true            # サブフォルダも見て、フォルダごとに見出しで区切る
  files: ['*.png', '*.pdf']   # 出すファイル（省略時は画像と動画）`}</Code>
      <Table
        head={['layout', '並べ方']}
        rows={[
          ['grid', '同じ大きさのタイルに切り抜いて並べる（既定）'],
          ['justified', '縦横比を保ち、行の高さを揃えて左から順に並べる'],
          ['masonry', '縦横比を保ち、列ごとに上から詰める（並びは列ごとに上から下）']
        ]}
      />
      <Table
        head={['種類', '拡張子', '押したとき']}
        rows={[
          ['画像', 'png・jpg・gif・webp・svg・avif・bmp・ico', '大きく出す'],
          ['動画', 'mp4・webm・m4v・ogv', '大きく出して再生'],
          ['そのほか', 'files で選んだもの', '既定のアプリで開く']
        ]}
      />
      <p>
        image
        と違い、ランチャーのフォルダの外のフォルダも指せます。フォルダにファイルを足したり消したりすると、並べ直します。
        ページ全体をギャラリーにしたいときは、そのページに gallery だけを置きます。
        上に出るフォルダ名を押すと、そのフォルダを開きます。
      </p>
      <Fold title="細かいきまり">
        <p>
          <code>files</code> はファイル名に当てるワイルドカードで、<code>*</code>（何文字でも）と{' '}
          <code>?</code>（1文字）を使えます。大文字と小文字は区別しません。<code>.</code>{' '}
          で始まるファイルとフォルダは出しません。1つのギャラリーに出すのは 2000
          ファイルまでです。動画は、mp4 なら H.264
          のように、アプリ（Chromium）で再生できる形式のものだけを再生できます。
        </p>
      </Fold>

      <h3>サウンドギャラリー（sounds）</h3>
      <p>
        フォルダを書くと、中の音声を一覧にして並べます。サブフォルダは字下げせず、パス（bgm /
        battle）の見出しで区切ります。見出しは最初は閉じていて、押すと開きます。▶
        かファイル名を押すと再生し、もう一度押すと止めます。行の右のバーは聞く位置で、押す・つまんで動かすと位置だけが変わります（鳴らしていない行なら、次の
        ▶ でそこから鳴らします）。別の音を押すと、前の音は止まります。
      </p>
      <Code lang="yaml">{`- sounds: assets/audio        # 相対パスは作業フォルダから。C:\\… などの絶対パスも書ける
  expanded: true              # 見出しを最初から全部開いておく（既定は false: 閉じておく）
  sort: date                  # 新しい順（既定は name: 名前の順）
  files: ['*.wav', '*.ogg']   # 絞り込むときだけ書く（省略時は下の表の音声を全部出す）
  width: 50%                  # 枠の幅（省略時は 620px まで）。50% を2つで横に並ぶ`}</Code>
      <Table
        head={['種類', '拡張子', '押したとき']}
        rows={[
          ['音声', 'wav・mp3・ogg・m4a・flac・opus・aac', '再生する・止める'],
          ['そのほか', 'files で選んだもの', '既定のアプリで開く']
        ]}
      />
      <p>
        上の帯の左のフォルダ名を押すと、そのフォルダを開きます。右の音量（スピーカーを押すと消音）・ループ・再生速度（0.5〜2
        倍。音の高さは変わりません）は、sounds で共通の設定です。sounds
        を2つ置いても同じ値を使い、どちらで変えても両方に効きます。値は覚えておかず、ウィンドウを開き直すと元に戻ります。
      </p>
      <Fold title="細かいきまり">
        <p>
          フォルダの直下のファイルを先頭に、サブフォルダを名前の順に並べます。音声の無いフォルダには見出しを出しません。長さは、行が画面に入ったときに読んで出します。
          ページを移ると、鳴っている音は止まります。<code>files</code>・<code>.</code>{' '}
          で始まる名前・2000 ファイルまでのきまりは、ギャラリーと同じです。
        </p>
      </Fold>
    </>
  )
}
