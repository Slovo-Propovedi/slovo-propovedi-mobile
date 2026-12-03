import { crc32 } from './crc32'
import { deflateStored } from './deflateStored'

const SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]
const BIT_DEPTH = 8
const COLOR_TYPE_RGBA = 6
const FILTER_NONE = 0

const pushUint32 = (target: number[], value: number) => {
  target.push((value >>> 24) & 0xff, (value >>> 16) & 0xff, (value >>> 8) & 0xff, value & 0xff)
}

const writeChunk = (target: number[], type: string, data: Uint8Array) => {
  pushUint32(target, data.length)

  const typeBytes = Uint8Array.from(type, char => char.charCodeAt(0))
  const body = new Uint8Array(typeBytes.length + data.length)
  body.set(typeBytes)
  body.set(data, typeBytes.length)

  target.push(...body)
  pushUint32(target, crc32(body))
}

const buildScanlines = (width: number, height: number, rgba: Uint8Array): Uint8Array => {
  const rowLength = width * 4
  const scanlines = new Uint8Array((rowLength + 1) * height)

  for (let row = 0; row < height; row += 1) {
    const targetOffset = row * (rowLength + 1)
    scanlines[targetOffset] = FILTER_NONE
    scanlines.set(rgba.subarray(row * rowLength, (row + 1) * rowLength), targetOffset + 1)
  }

  return scanlines
}

/**
 * Encodes an RGBA pixel buffer as a PNG byte array. Uses 8-bit RGBA with no
 * interlace and a single IDAT chunk (zlib "stored" blocks), the smallest correct
 * encoder for tiny blurhash previews.
 * @param width - Image width in pixels.
 * @param height - Image height in pixels.
 * @param rgba - Row-major RGBA bytes (`width * height * 4`).
 * @returns PNG file bytes.
 */
export const encodePng = (width: number, height: number, rgba: Uint8Array): Uint8Array => {
  const expectedLength = width * height * 4
  if (width <= 0 || height <= 0) throw new Error(`Invalid PNG size: ${width}x${height}`)
  if (rgba.length !== expectedLength)
    throw new Error(`RGBA length ${rgba.length} does not match ${width}x${height}`)

  const ihdr = new Uint8Array(13)
  const header = new DataView(ihdr.buffer)
  header.setUint32(0, width)
  header.setUint32(4, height)
  ihdr[8] = BIT_DEPTH
  ihdr[9] = COLOR_TYPE_RGBA
  ihdr[10] = 0
  ihdr[11] = 0
  ihdr[12] = 0

  const idat = deflateStored(buildScanlines(width, height, rgba))
  const output: number[] = [...SIGNATURE]
  writeChunk(output, 'IHDR', ihdr)
  writeChunk(output, 'IDAT', idat)
  writeChunk(output, 'IEND', new Uint8Array())

  return Uint8Array.from(output)
}
