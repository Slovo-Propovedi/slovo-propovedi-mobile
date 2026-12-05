import { adler32 } from './crc32'

const ZLIB_HEADER = [0x78, 0x01]
const MAX_BLOCK_LENGTH = 0xffff

const pushUint16 = (target: number[], value: number) => {
  target.push(value & 0xff, (value >>> 8) & 0xff)
}

const pushUint32 = (target: number[], value: number) => {
  target.push((value >>> 24) & 0xff, (value >>> 16) & 0xff, (value >>> 8) & 0xff, value & 0xff)
}

/**
 * Wraps raw bytes in a valid zlib stream made of uncompressed ("stored") deflate
 * blocks. PNG requires the zlib container; stored blocks keep the encoder small
 * and fast, which is exactly right for a 32–48 px preview.
 * @param raw - Uncompressed scanline bytes.
 * @returns Complete zlib stream (header, stored blocks, Adler-32 trailer).
 */
export const deflateStored = (raw: Uint8Array): Uint8Array => {
  const output = [...ZLIB_HEADER]
  let offset = 0

  do {
    const length = Math.min(MAX_BLOCK_LENGTH, raw.length - offset)
    const isFinal = offset + length >= raw.length

    output.push(isFinal ? 1 : 0)
    pushUint16(output, length)
    pushUint16(output, ~length & 0xffff)
    for (let index = 0; index < length; index += 1) output.push(raw[offset + index])
    offset += length
  } while (offset < raw.length)

  pushUint32(output, adler32(raw))

  return Uint8Array.from(output)
}
