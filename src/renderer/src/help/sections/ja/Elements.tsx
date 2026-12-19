import { Callout, CheatSheet, H3, SampleView, Table } from '../../parts'
import { ELEMENT_CHEATS, EXAMPLES } from '../../examples'
import type { SectionProps } from '../../parts'

/** ヘルプの章「選択肢」 */
export function Elements({ platform }: SectionProps): React.JSX.Element {
  return (
    <>
      <p>
        値を選ぶための部品です。選んだ値は、ほかのボタンのコマンドやパスに{' '}
        <code>{'${select:ID}'}</code> と書いて差し込みます。function からは{' '}
        <code>ctx.select.ID</code> で読めます。
      </p>
      <H3 id="cheat-sheet">チートシート</H3>
      <CheatSheet cheats={ELEMENT_CHEATS} platform={platform} />

      <H3 id="select">選択（select）</H3>
      <p>
        ドロップダウンから1つ選びます。<code>{'${select:ID}'}</code> はコマンドのほか、
        <code>env</code>、パス、URL、<code>confirm</code>{' '}
        の文にも書けます。下の例では、接続先を選んでからデプロイのボタンを押します。
      </p>
      <SampleView example={EXAMPLES.select} platform={platform} />
      <Table
        head={['キー', '内容']}
        rows={[
          ['select', 'select の ID（英数字と - _）'],
          ['label', '選択肢の左に出す文字'],
          ['options', '選択肢。値だけか { label, value } を並べる'],
          ['default', '既定値（省略時は最初の選択肢）'],
          ['remember', 'true なら選んだ値を記憶し、開き直しても使う（省略時は記憶しない）']
        ]}
      />
      <p>
        記憶した値は、この PC
        のアプリの中に案件ごとに保存します。案件のファイルは書き換えないので、リポジトリに差分は出ません。
      </p>

      <H3 id="radio">ラジオボタン（radio）</H3>
      <p>
        選択肢を横に並べて、1つを選びます。選択肢が少ないときは、ドロップダウンより一目でわかります。
        <code>select</code> を <code>radio</code> に変えるだけで、ほかの書き方も値の使い方も select
        と同じです。
      </p>
      <SampleView example={EXAMPLES.radio} platform={platform} />
      <Table
        head={['キー', '内容']}
        rows={[
          ['radio', 'ID（英数字と - _）'],
          ['label', '選択肢の左に出す文字'],
          ['options', '選択肢。値だけか { label, value } を並べる'],
          ['default', '既定値（省略時は最初の選択肢）'],
          ['remember', 'select と同じ']
        ]}
      />

      <H3 id="checkbox">チェックボックス（checkbox）</H3>
      <p>
        オンとオフを切り替えます。それぞれのときに差し込む値を <code>on</code> と <code>off</code>{' '}
        に書きます。下の例では、チェックが入っているときだけ <code>--dry-run</code>{' '}
        を付けて実行します。
      </p>
      <SampleView example={EXAMPLES.checkbox} platform={platform} />
      <Table
        head={['キー', '内容']}
        rows={[
          ['checkbox', 'ID（英数字と - _）'],
          ['label', 'チェックの右に出す文字（省略時は ID）'],
          ['on', 'オンのときの値（省略時は true）'],
          ['off', "オフのときの値（省略時は false）。空にするなら ''"],
          ['default', 'true なら最初からオン（省略時はオフ）'],
          ['remember', 'select と同じ']
        ]}
      />
      <H3 id="slider">スライダー（slider）</H3>
      <p>
        つまみを左右に動かして値を選びます。<code>min</code> と <code>max</code> を書くと数値を、
        <code>options</code> を書くと選択肢を左から順に選べます。
        {'いまの値はつまみの右に出ます。クリックしてから ← → キーでも動かせます。'}
      </p>
      <SampleView example={EXAMPLES.slider} platform={platform} />
      <Table
        head={['キー', '内容']}
        rows={[
          ['slider', 'ID（英数字と - _）'],
          ['label', 'つまみの左に出す文字'],
          ['min・max', '数値の範囲'],
          ['step', '数値の刻み（省略時は 1）'],
          ['options', 'min・max の代わりに書く選択肢。select と同じ'],
          ['default', '既定値（省略時は min か、最初の選択肢）'],
          ['width', 'つまみの幅（px）。50% のような割合なら、ラベルと値を含めた全体の幅'],
          ['input', 'true なら、値を直接入れる欄を右に出す（数値のときだけ）'],
          ['remember', 'select と同じ']
        ]}
      />
      <p>
        直接入れた値は、Enter を押すか欄の外をクリックしたときに確定します。範囲の外の値は min か
        max に、刻みに合わない値はいちばん近い刻みに直します。
      </p>

      <Callout kind="warning">
        ID は select・radio・checkbox・slider で共通で、ページや種類が違っても同じ ID
        なら同じ値です。別の値を持たせたいときは ID を分けてください。
      </Callout>
    </>
  )
}
