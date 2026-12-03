// Standard (RFC 4648 §4) base64 with `+/` alphabet and `=` padding. Deliberately
// dependency-free: `btoa`/`atob` are not guaranteed on every runtime, and the
// PNG data-URI path needs byte-exact encoding rather than string coercion.

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'
const PADDING = '='

const buildLookup = (): Record<string, number> => {
  const lookup: Record<string, number> = {}

  for (let index = 0; index < ALPHABET.length; index += 1) lookup[ALPHABET[index]] = index

  return lookup
}

const LOOKUP = buildLookup()

/**
 * Encodes raw bytes as a padded standard base64 string.
 * @param bytes - Bytes to encode.
 * @returns Base64 string.
 */
export const bytesToBase64 = (bytes: Uint8Array): string => {
  let result = ''

  for (let index = 0; index < bytes.length; index += 3) {
    const first = bytes[index]
    const second = bytes[index + 1]
    const third = bytes[index + 2]
    const triple = (first << 16) | ((second ?? 0) << 8) | (third ?? 0)

    result += ALPHABET[(triple >> 18) & 0x3f]
    result += ALPHABET[(triple >> 12) & 0x3f]
    result += second === undefined ? PADDING : ALPHABET[(triple >> 6) & 0x3f]
    result += third === undefined ? PADDING : ALPHABET[triple & 0x3f]
  }

  return result
}

/**
 * Decodes a padded or unpadded standard base64 string back to raw bytes.
 * @param value - Base64 string.
 * @returns Decoded bytes.
 */
export const base64ToBytes = (value: string): Uint8Array => {
  const clean = value.replace(/\s+/g, '').replace(/=+$/, '')
  const bytes: number[] = []
  let buffer = 0
  let bits = 0

  for (const char of clean) {
    const digit = LOOKUP[char]
    if (digit === undefined) throw new Error(`Invalid base64 character: ${char}`)

    buffer = (buffer << 6) | digit
    bits += 6
    if (bits >= 8) {
      bits -= 8
      bytes.push((buffer >> bits) & 0xff)
    }
  }

  return Uint8Array.from(bytes)
}
