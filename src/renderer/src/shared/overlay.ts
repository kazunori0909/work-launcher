/**
 * 確認・履歴・拡大表示など、暗い背景を敷いて重ねるものを出す先。
 * `data-overlay-host` の付いた要素があればその中（Web サイトの体験ページのランチャーの枠）、無ければ画面全体
 * （→ docs/design.md「Web サイト」）
 */
export const overlayHost = (): Element =>
  document.querySelector('[data-overlay-host]') ?? document.body
