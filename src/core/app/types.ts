/** アプリに入っているサードパーティのライブラリ（scripts/licenses.mjs がビルド時に集める） */
export interface ThirdPartyLicense {
  name: string
  version: string
  /** package.json の license（SPDX の式） */
  license: string
  /** LICENSE ファイルの本文。無ければ空 */
  text: string
}
