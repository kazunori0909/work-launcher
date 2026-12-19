import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { rangeTextLength, snapToRange } from '../../../../core/page/items'
import type { SelectItem } from '../../../../core/page/items'

interface Props {
  item: SelectItem
  /** いまの値（選択肢の値か、数値の slider なら数の文字列） */
  value: string
  disabled: boolean
  onChange(value: string): void
}

/**
 * slider。数値（range）か、選択肢を左から並べたもの。
 * つまみを動かしている間は表示だけを変え、値を変える（change・記憶）のは、離したときと
 * キーで動かしたとき（ブラウザの change イベント）だけにする
 */
export function SliderView({ item, value, disabled, onChange }: Props): React.JSX.Element {
  const { range, options } = item
  // 選択肢のスライダーは、選択肢の位置（0 から）をつまみの値にする
  const index = options.findIndex((o) => o.value === value)
  const position = range ? value : String(Math.max(0, index))
  const toValue = (pos: string): string => (range ? pos : (options[Number(pos)]?.value ?? value))
  const shown = (v: string): string =>
    range ? v : (options.find((o) => o.value === v)?.label ?? v)

  const [draft, setDraft] = useState<string>()
  const ref = useRef<HTMLInputElement>(null)
  const commit = (next: string): void => {
    setDraft(undefined)
    if (next !== value) onChange(next)
  }
  const onNativeChange = useEffectEvent((pos: string) => commit(toValue(pos)))
  // React の onChange はつまみが動くたびに来るので、確定はブラウザの change イベントで受ける
  useEffect(() => {
    const input = ref.current
    if (!input) return
    const listener = (): void => onNativeChange(input.value)
    input.addEventListener('change', listener)
    return () => input.removeEventListener('change', listener)
  }, [])

  const current = draft !== undefined ? toValue(draft) : value
  // 値の文字の幅を揃え、つまみを動かしても並びが揺れないようにする
  const widest = range ? rangeTextLength(range) : Math.max(...options.map((o) => o.label.length))
  // % は項目全体の幅（items.css の .item-slider-wide）、px はつまみの幅
  const wide = item.width?.endsWith('%') ?? false

  return (
    <div
      className={wide ? 'item-select item-slider item-slider-wide' : 'item-select item-slider'}
      style={wide ? ({ '--slider-width': item.width } as React.CSSProperties) : undefined}
      data-tooltip={item.tooltip}
    >
      {item.label && <span className="item-select-label">{item.label}</span>}
      <input
        ref={ref}
        type="range"
        aria-label={item.label ?? item.name}
        aria-valuetext={shown(current)}
        disabled={disabled}
        min={range ? range.min : 0}
        max={range ? range.max : options.length - 1}
        step={range ? range.step : 1}
        value={draft ?? position}
        style={item.width !== undefined && !wide ? { width: item.width } : undefined}
        onChange={(e) => setDraft(e.target.value)}
      />
      {item.input && range ? (
        <SliderInput
          value={current}
          range={range}
          label={item.label ?? item.name}
          disabled={disabled}
          onCommit={commit}
        />
      ) : (
        <span className="item-slider-value" style={{ minWidth: `${widest}ch` }}>
          {shown(current)}
        </span>
      )}
    </div>
  )
}

interface InputProps {
  value: string
  range: NonNullable<SelectItem['range']>
  label: string
  disabled: boolean
  onCommit(value: string): void
}

/**
 * 値を直接入れる欄。打ち込んだ値は Enter か、フォーカスが外れたときに、範囲に寄せて刻みに丸めて確定する。
 * Esc で打ち込みをやめる
 */
function SliderInput({ value, range, label, disabled, onCommit }: InputProps): React.JSX.Element {
  const [text, setText] = useState<string>()
  const done = (entered = text): void => {
    if (entered === undefined) return
    setText(undefined)
    const n = entered.trim() === '' ? NaN : Number(entered)
    if (Number.isFinite(n)) onCommit(String(snapToRange(n, range)))
  }
  return (
    <input
      type="number"
      className="item-slider-input"
      aria-label={label}
      disabled={disabled}
      min={range.min}
      max={range.max}
      step={range.step}
      value={text ?? value}
      // 幅は、取りうる値のいちばん長い文字数に、余白と増減のボタンの分を足す（items.css）
      style={{ '--chars': rangeTextLength(range) } as React.CSSProperties}
      onChange={(e) => {
        // ↑ ↓ と増減のボタンは inputType が空。打ち込みと違い、その場で確定する
        if ((e.nativeEvent as InputEvent).inputType) setText(e.target.value)
        else done(e.target.value)
      }}
      onBlur={() => done()}
      onKeyDown={(e) => {
        if (e.key === 'Enter') done()
        if (e.key === 'Escape') setText(undefined)
      }}
    />
  )
}
