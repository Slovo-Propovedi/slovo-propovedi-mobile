import { decode, isBlurhashValid } from 'blurhash'
import { bytesToBase64 } from '../base64'
import { encodePng } from '../png/encodePng'

// Small preview decoded locally from the server-computed hash. The client only
// ever DECODES: encoding components/colors is server-side. The third blurhash
// `decode` arity is `punch`, not the server's `linear` encode flag — that flag
// only affects how the hash was produced, and the hash itself is decode-only.
const PREVIEW_WIDTH = 48
const PREVIEW_HEIGHT = 32

/**
 * Decodes a BlurHash into a PNG data URI suitable for `expo-image`.
 * @param hash - Server-computed blurhash, or null when not generated yet.
 * @returns `data:image/png;base64,…` or null for a missing/invalid hash.
 */
export const blurhashToDataUri = (hash: null | string): null | string => {
  if (!hash || !isBlurhashValid(hash).result) return null

  const pixels = decode(hash, PREVIEW_WIDTH, PREVIEW_HEIGHT)
  const rgba = new Uint8Array(pixels.buffer, pixels.byteOffset, pixels.byteLength)
  const png = encodePng(PREVIEW_WIDTH, PREVIEW_HEIGHT, rgba)

  return `data:image/png;base64,${bytesToBase64(png)}`
}
