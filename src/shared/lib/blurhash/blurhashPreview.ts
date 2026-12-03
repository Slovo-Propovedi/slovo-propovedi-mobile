import { decode, isBlurhashValid } from 'blurhash'
import { bytesToBase64 } from '../base64'
import { encodePng } from '../png/encodePng'

// Small preview decoded locally from the server-computed hash. The client only
// ever DECODES: encoding components/colors is server-side. The third blurhash
// `decode` arity is `punch`, not the server's `linear` encode flag — that flag
// only affects how the hash was produced, and the hash itself is decode-only.
const MAX_PREVIEW_SIDE = 48
const DEFAULT_ASPECT_RATIO = 3 / 2

/**
 * Smallest pixel size that matches the cover's aspect ratio while keeping the
 * longest side at most {@link MAX_PREVIEW_SIDE} px.
 * @param aspectRatio - Image width divided by height, or null while unknown.
 */
export const blurhashPreviewSize = (
  aspectRatio: null | number | undefined,
): {
  height: number
  width: number
} => {
  const ratio =
    aspectRatio !== null &&
    aspectRatio !== undefined &&
    Number.isFinite(aspectRatio) &&
    aspectRatio > 0
      ? aspectRatio
      : DEFAULT_ASPECT_RATIO

  return ratio >= 1
    ? { height: Math.max(1, Math.round(MAX_PREVIEW_SIDE / ratio)), width: MAX_PREVIEW_SIDE }
    : { height: MAX_PREVIEW_SIDE, width: Math.max(1, Math.round(MAX_PREVIEW_SIDE * ratio)) }
}

/**
 * Decodes a BlurHash into a PNG data URI suitable for `expo-image`, shaped like
 * the cover when its aspect ratio is known.
 * @param hash - Server-computed blurhash, or null when not generated yet.
 * @param aspectRatio - Cover width divided by height; defaults to 3:2.
 * @returns `data:image/png;base64,…` or null for a missing/invalid hash.
 */
export const blurhashToDataUri = (
  hash: null | string,
  aspectRatio?: null | number,
): null | string => {
  if (!hash || !isBlurhashValid(hash).result) return null

  const { height, width } = blurhashPreviewSize(aspectRatio)
  const pixels = decode(hash, width, height)
  const rgba = new Uint8Array(pixels.buffer, pixels.byteOffset, pixels.byteLength)
  const png = encodePng(width, height, rgba)

  return `data:image/png;base64,${bytesToBase64(png)}`
}
