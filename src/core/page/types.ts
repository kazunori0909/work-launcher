// 項目とページの形（設定ファイルを読み込んで正規化したあと。仕様は docs/config.md）
import type { AlertKind } from '../embed/alert'
import type { GitRepo } from '../git/git'
import type { GalleryLayout, GallerySort } from '../media/types'
import type { ExecKind } from '../run/types'

export interface ItemCommon {
  id?: string
  label?: string
  icon?: string
  tooltip?: string
  confirm?: string
  when?: ItemWhen
}

/**
 * enabledWhen・disabledWhen（select の ID → 値の並び）。値の並びは「どれか」、ID を並べると「すべて」。
 * checkbox は true / false でも書ける。enabled なら合うときだけ押せる、そうでなければ合うときに押せない
 */
export interface ItemWhen {
  enabled: boolean
  values: Record<string, Array<string | boolean>>
}

export type Item =
  | (ItemCommon & { kind: 'function'; fn: string })
  | (ItemCommon & { kind: 'excel' | 'powerpoint' | 'word'; path: string; readonly: boolean })
  | (ItemCommon & { kind: 'open'; path: string })
  | (ItemCommon & {
      kind: 'exec'
      scripts: Partial<Record<ExecKind, string>>
      cwd?: string
      env?: Record<string, string>
      encoding?: string
    })
  | (ItemCommon & { kind: 'html' | 'markdown'; content: string })
  | (ItemCommon & { kind: 'mdfile'; path: string })
  | (ItemCommon & { kind: 'url'; url: string; params?: Record<string, string> })
  /** 押すと ids の select・radio・checkbox を初期値に戻す（ctx.reset と同じ） */
  | (ItemCommon & { kind: 'reset'; ids: string[] })
  | { kind: 'group'; id?: string; icon?: string; title?: string; when?: ItemWhen; items: Item[] }
  | { kind: 'buttons'; id?: string; when?: ItemWhen; items: Item[] }
  /** 折りたたみ。text（書いたままの文）を先に、items を後に出す */
  | {
      kind: 'details'
      id?: string
      icon?: string
      title: string
      text?: string
      open: boolean
      /** 枠で囲む */
      frame: boolean
      items: Item[]
    }
  | (ItemCommon & {
      kind: 'select'
      /** select の ID。`${select:ID}` で参照する（id と同じ値） */
      name: string
      /** 画面での出し方。radio・checkbox・slider も値の扱いは select と同じ（checkbox は on・off の2択） */
      control: SelectControl
      /** 選択肢。数値の slider（range があるとき）は空 */
      options: SelectOption[]
      /** 数値の slider の範囲。値は刻みに合う数の文字列（→ snapToRange） */
      range?: SliderRange
      /**
       * slider の幅（CSS の px か %）。px はつまみの幅、% は置いた場所に対する項目全体の幅。
       * 省略時は既定の幅
       */
      width?: string
      /** 数値の slider の横に、値を直接入れる欄を出す */
      input?: boolean
      default?: string
      remember: boolean
      /** 画面で値を変えたときに呼ぶ関数（scripts の関数名） */
      change?: string
    })
  /**
   * 画像。width は CSS の長さ（px か %）。zoom なら押すとウィンドウの中で拡大する。
   * label は画像の代わりの文字（alt）
   */
  | {
      kind: 'image'
      id?: string
      path: string
      label?: string
      tooltip?: string
      width?: string
      zoom: boolean
    }
  /**
   * フォルダの画像・動画を並べる。path は未展開（相対は workDir 起点）。
   * size はタイルの幅（px。justified では行の高さ）、aspect は grid のタイルの比率（CSS の aspect-ratio）
   */
  | {
      kind: 'gallery'
      id?: string
      path: string
      layout: GalleryLayout
      size: number
      aspect: string
      /** タイルの下にファイル名を出す */
      caption: boolean
      sort: GallerySort
      /** 出すファイル名のワイルドカード。省略時は画像と動画 */
      files?: string[]
      /** サブフォルダも見て、フォルダごとに見出しで区切る */
      subfolders: boolean
    }
  /**
   * フォルダの音声を並べる。サブフォルダはフォルダのパスの見出しで区切る。path は未展開（相対は workDir 起点）。
   * 見出しは最初は閉じておき、expanded なら全部開いておく（ファイルが多くても見通せるように）
   */
  | {
      kind: 'sounds'
      id?: string
      path: string
      sort: GallerySort
      /** 出すファイル名のワイルドカード。省略時は音声 */
      files?: string[]
      expanded: boolean
      /** 枠の幅（CSS の px か %）。省略時は既定の幅 */
      width?: string
    }
  /** アラート（note・tip などの項目）。text は書いたままの文 */
  | { kind: 'alert'; id?: string; level: AlertKind; text: string }
  /** git のリポジトリの表。クローンする先の親フォルダと fetch の間隔は、最上位の scm で決める */
  | { kind: 'git'; id?: string; icon?: string; title?: string; repos: GitRepo[] }
  | { kind: 'break'; id?: string }
  | { kind: 'heading'; id?: string; text: string }
  | { kind: 'error'; id?: string; message: string }

/** select と同じ扱いになる種類キー */
export const SELECT_CONTROLS = ['select', 'radio', 'checkbox', 'slider'] as const
export type SelectControl = (typeof SELECT_CONTROLS)[number]

/** 数値の slider の範囲。step は min から数える */
export interface SliderRange {
  min: number
  max: number
  step: number
}

export interface SelectOption {
  label: string
  value: string
}

/** 子の項目を持つ項目 */
export type ItemContainer = Extract<Item, { items: Item[] }>

/** ボタングループの中に置ける項目の種類 */
export const BUTTON_KINDS = [
  'function',
  'excel',
  'powerpoint',
  'word',
  'open',
  'exec',
  'url',
  'reset'
] as const
export type ButtonItem = Extract<Item, { kind: (typeof BUTTON_KINDS)[number] }>

/** ボタンになる項目か（BUTTON_KINDS の種類） */
export const isButton = (item: Item): item is ButtonItem =>
  (BUTTON_KINDS as readonly string[]).includes(item.kind)

export interface Page {
  id: string
  title?: string
  icon?: string
  cwd?: string
  items: Item[]
  /** ローカル設定でだけ意味を持つ。合成後は残らない */
  replace?: boolean
}

/** 画面で押せない項目。all なら全部、そうでなければ ids（項目の id・select の ID）に当たるもの */
export interface DisabledItems {
  all: boolean
  ids: string[]
}

/** ウィンドウごとの項目の状態（JS の ctx.set・ctx.enable・ctx.disable で変わる） */
export interface ItemState {
  /** select の値（ID → 値） */
  select: Record<string, string>
  disabled: DisabledItems
}
