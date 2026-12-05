// 画像の先頭のバイトから、幅と高さを読む（ギャラリーの justified で縦横比に使う）。
// 画面とメインの両方から使うため、node: モジュールに依存させない

export interface ImageSize {
  width: number
  height: number
}

/** 大きさを読むのに読み込む先頭のバイト数（jpeg の EXIF が長いと、この先に大きさがあって読めないことがある） */
export const IMAGE_HEAD_BYTES = 128 * 1024

/** 読めない・知らない形式なら undefined */
export function imageSize(buf: Uint8Array, name: string): ImageSize | undefined {
  const ext = name.slice(name.lastIndexOf('.') + 1).toLowerCase()
  const size = ext === 'svg' ? svgSize(new TextDecoder().decode(buf)) : binarySize(buf)
  return size && size.width > 0 && size.height > 0 ? size : undefined
}

function binarySize(b: Uint8Array): ImageSize | undefined {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength)
  const ascii = (at: number, len: number): string =>
    String.fromCharCode(...b.subarray(at, at + len))
  if (b.length < 24) return undefined
  // PNG: IHDR の幅と高さ（ビッグエンディアン）
  if (v.getUint32(0) === 0x89504e47) return { width: v.getUint32(16), height: v.getUint32(20) }
  if (ascii(0, 3) === 'GIF') return { width: v.getUint16(6, true), height: v.getUint16(8, true) }
  // BMP: 高さは負なら上下逆の並び
  if (ascii(0, 2) === 'BM') {
    return { width: v.getInt32(18, true), height: Math.abs(v.getInt32(22, true)) }
  }
  // ICO: 先頭の画像の大きさ（0 は 256）
  if (v.getUint32(0) === 0x00000100) return { width: b[6] || 256, height: b[7] || 256 }
  if (ascii(0, 4) === 'RIFF' && ascii(8, 4) === 'WEBP') return webpSize(b, v, ascii(12, 4))
  if (b[0] === 0xff && b[1] === 0xd8) return jpegSize(b, v)
  if (ascii(4, 4) === 'ftyp') return avifSize(b, v, ascii)
  return undefined
}

function webpSize(b: Uint8Array, v: DataView, chunk: string): ImageSize | undefined {
  if (b.length < 30) return undefined
  if (chunk === 'VP8 ') {
    return { width: v.getUint16(26, true) & 0x3fff, height: v.getUint16(28, true) & 0x3fff }
  }
  if (chunk === 'VP8L') {
    const bits = v.getUint32(21, true)
    return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 }
  }
  if (chunk === 'VP8X') {
    const w = b[24] | (b[25] << 8) | (b[26] << 16)
    const h = b[27] | (b[28] << 8) | (b[29] << 16)
    return { width: w + 1, height: h + 1 }
  }
  return undefined
}

/**
 * SOF（C0〜CF のうち C4・C8・CC を除く）の幅と高さ。
 * EXIF の向きが 90°・270° 回すもの（5〜8）なら、画面で回して出すのに合わせて幅と高さを入れ替える
 */
function jpegSize(b: Uint8Array, v: DataView): ImageSize | undefined {
  let at = 2
  let rotated = false
  while (at + 9 < b.length) {
    if (b[at] !== 0xff) return undefined
    const marker = b[at + 1]
    if (marker === 0xff) {
      at++
      continue
    }
    const len = v.getUint16(at + 2)
    if (marker === 0xe1) rotated ||= exifRotated(v, at + 4, at + 2 + len)
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
      const width = v.getUint16(at + 7)
      const height = v.getUint16(at + 5)
      return rotated ? { width: height, height: width } : { width, height }
    }
    at += 2 + len
  }
  return undefined
}

/** APP1 の中身（start〜end）が Exif で、IFD0 の向き（0x0112）が 5〜8 か */
function exifRotated(v: DataView, start: number, end: number): boolean {
  const limit = Math.min(end, v.byteLength)
  // "Exif\0\0" の後ろが TIFF のヘッダー（II はリトルエンディアン、MM はビッグエンディアン）
  if (start + 14 > limit || v.getUint32(start) !== 0x45786966 || v.getUint16(start + 4) !== 0) {
    return false
  }
  const tiff = start + 6
  const little = v.getUint16(tiff) === 0x4949
  if (!little && v.getUint16(tiff) !== 0x4d4d) return false
  const ifd = tiff + v.getUint32(tiff + 4, little)
  if (ifd + 2 > limit) return false
  const count = v.getUint16(ifd, little)
  for (let i = 0; i < count; i++) {
    const entry = ifd + 2 + i * 12
    if (entry + 12 > limit) return false
    if (v.getUint16(entry, little) === 0x0112) {
      const orientation = v.getUint16(entry + 8, little)
      return orientation >= 5 && orientation <= 8
    }
  }
  return false
}

/** AVIF（HEIF）: ispe ボックスの幅と高さ。最初に見つかったものを使う */
function avifSize(
  b: Uint8Array,
  v: DataView,
  ascii: (at: number, len: number) => string
): ImageSize | undefined {
  for (let at = 8; at + 16 <= b.length; at++) {
    if (b[at] === 0x69 && ascii(at, 4) === 'ispe') {
      return { width: v.getUint32(at + 8), height: v.getUint32(at + 12) }
    }
  }
  return undefined
}

/** svg の width・height（単位なしか px）。無ければ viewBox */
function svgSize(text: string): ImageSize | undefined {
  const tag = /<svg\b[^>]*>/i.exec(text)?.[0]
  if (!tag) return undefined
  const attr = (name: string): string | undefined =>
    new RegExp(`\\s${name}\\s*=\\s*["']([^"']*)["']`, 'i').exec(tag)?.[1]
  const px = (s: string | undefined): number | undefined => {
    const m = s && /^\s*(\d+(?:\.\d+)?)\s*(px)?\s*$/.exec(s)
    return m ? Number(m[1]) : undefined
  }
  const width = px(attr('width'))
  const height = px(attr('height'))
  if (width && height) return { width, height }
  const box = attr('viewBox')
    ?.trim()
    .split(/[\s,]+/)
    .map(Number)
  if (box?.length === 4 && box[2] > 0 && box[3] > 0) return { width: box[2], height: box[3] }
  return undefined
}
