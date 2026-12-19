import { Callout, CheatSheet, H3, SampleView, Table } from '../../parts'
import { ELEMENT_CHEATS_EN, EXAMPLES_EN } from '../../examples.en'
import type { SectionProps } from '../../parts'

/** ヘルプの章「選択肢」（英語） */
export function Elements({ platform }: SectionProps): React.JSX.Element {
  return (
    <>
      <p>
        These are controls for choosing values. Put the chosen value into another button&apos;s
        command or path by writing <code>{'${select:ID}'}</code>. In a function, read it with{' '}
        <code>ctx.select.ID</code>.
      </p>
      <H3 id="cheat-sheet">Cheat sheet</H3>
      <CheatSheet cheats={ELEMENT_CHEATS_EN} platform={platform} />

      <H3 id="select">Select (select)</H3>
      <p>
        Pick one from a drop-down. Besides commands, <code>{'${select:ID}'}</code> can be written in{' '}
        <code>env</code>, paths, URLs and <code>confirm</code> messages. In the example below, you
        choose the target and then press the deploy button.
      </p>
      <SampleView example={EXAMPLES_EN.select} platform={platform} />
      <Table
        head={['Key', 'Meaning']}
        rows={[
          ['select', 'ID of the select (letters, digits, - and _)'],
          ['label', 'Text shown to the left of the choices'],
          ['options', 'Choices: values, or { label, value }'],
          ['default', 'Default value (the first choice if omitted)'],
          ['remember', 'If true, remembers the choice for the next time (default: not remembered)']
        ]}
      />
      <p>
        Remembered values are stored per project inside the app on this PC. Project files are not
        changed, so there is no diff in the repository.
      </p>

      <H3 id="radio">Radio buttons (radio)</H3>
      <p>
        Choices are shown in a row and you pick one. With few choices, this is easier to see at a
        glance than a drop-down. Just change <code>select</code> to <code>radio</code>; everything
        else, including how the value is used, is the same as select.
      </p>
      <SampleView example={EXAMPLES_EN.radio} platform={platform} />
      <Table
        head={['Key', 'Meaning']}
        rows={[
          ['radio', 'ID (letters, digits, - and _)'],
          ['label', 'Text shown to the left of the choices'],
          ['options', 'Choices: values, or { label, value }'],
          ['default', 'Default value (the first choice if omitted)'],
          ['remember', 'Same as select']
        ]}
      />

      <H3 id="checkbox">Checkbox (checkbox)</H3>
      <p>
        Switches on and off. Write the value to put in for each state in <code>on</code> and{' '}
        <code>off</code>. In the example below, <code>--dry-run</code> is added only when it is
        checked.
      </p>
      <SampleView example={EXAMPLES_EN.checkbox} platform={platform} />
      <Table
        head={['Key', 'Meaning']}
        rows={[
          ['checkbox', 'ID (letters, digits, - and _)'],
          ['label', 'Text shown to the right of the box (the ID if omitted)'],
          ['on', 'Value when on (true if omitted)'],
          ['off', "Value when off (false if omitted). Write '' for empty"],
          ['default', 'If true, starts checked (unchecked if omitted)'],
          ['remember', 'Same as select']
        ]}
      />
      <H3 id="slider">Slider (slider)</H3>
      <p>
        Drag the knob left or right to choose a value. Write <code>min</code> and <code>max</code>{' '}
        to choose a number, or <code>options</code> to choose from the choices in order from the
        left. The current value is shown to the right of the knob. You can also click it and move it
        with the ← → keys.
      </p>
      <SampleView example={EXAMPLES_EN.slider} platform={platform} />
      <Table
        head={['Key', 'Meaning']}
        rows={[
          ['slider', 'ID (letters, digits, - and _)'],
          ['label', 'Text shown to the left of the knob'],
          ['min, max', 'Range of the number'],
          ['step', 'Step of the number (1 if omitted)'],
          ['options', 'Choices, instead of min and max. Same as select'],
          ['default', 'Default value (min or the first choice if omitted)'],
          ['width', 'Width of the slider (px), or of the whole item with a percentage such as 50%'],
          ['input', 'If true, shows a box to type the value in (numbers only)'],
          ['remember', 'Same as select']
        ]}
      />
      <p>
        A typed value is applied when you press Enter or click outside the box. A value out of range
        becomes min or max, and a value between steps becomes the nearest step.
      </p>

      <Callout kind="warning">
        IDs are shared by select, radio, checkbox and slider: the same ID means the same value, even
        on another page or for a different kind. Use different IDs to keep values separate.
      </Callout>
    </>
  )
}
