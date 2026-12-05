import { inflateSync } from 'node:zlib'
import { base64ToBytes, bytesToBase64 } from '../base64'
import { crc32 } from './crc32'
import { encodePng } from './encodePng'

const SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]

const readUint32 = (bytes: Uint8Array, offset: number) =>
  ((bytes[offset] << 24) |
    (bytes[offset + 1] << 16) |
    (bytes[offset + 2] << 8) |
    bytes[offset + 3]) >>>
  0

const readChunk = (bytes: Uint8Array, offset: number) => {
  const length = readUint32(bytes, offset)
  const type = String.fromCharCode(...bytes.subarray(offset + 4, offset + 8))
  const data = bytes.subarray(offset + 8, offset + 8 + length)
  const checksum = readUint32(bytes, offset + 8 + length)

  return { checksum, data, length, total: length + 12, type }
}

const buildRgba = (width: number, height: number) => {
  const rgba = new Uint8Array(width * height * 4)
  for (let index = 0; index < rgba.length; index += 1) rgba[index] = index % 256

  return rgba
}

describe('encodePng', () => {
  const width = 3
  const height = 2
  const rgba = buildRgba(width, height)
  const png = encodePng(width, height, rgba)

  test('writes the PNG signature', () => {
    expect(Array.from(png.subarray(0, 8))).toEqual(SIGNATURE)
  })

  test('writes a valid IHDR chunk with the image size', () => {
    const ihdr = readChunk(png, 8)

    expect(ihdr.type).toBe('IHDR')
    expect(readUint32(ihdr.data, 0)).toBe(width)
    expect(readUint32(ihdr.data, 4)).toBe(height)
    expect(ihdr.data[8]).toBe(8)
    expect(ihdr.data[9]).toBe(6)
  })

  test('writes chunks with matching CRC-32 checksums', () => {
    let offset = 8

    while (offset < png.length) {
      const chunk = readChunk(png, offset)
      const body = png.subarray(offset + 4, offset + 8 + chunk.length)

      expect(crc32(body)).toBe(chunk.checksum)
      offset += chunk.total
    }

    expect(offset).toBe(png.length)
  })

  test('IDAT inflates back to filtered RGBA scanlines', () => {
    const idat = readChunk(png, 8 + readChunk(png, 8).total)
    const raw = new Uint8Array(inflateSync(Buffer.from(idat.data)))
    const rowLength = width * 4

    for (let row = 0; row < height; row += 1) {
      const rowStart = row * (rowLength + 1)
      expect(raw[rowStart]).toBe(0)
      expect(Array.from(raw.subarray(rowStart + 1, rowStart + 1 + rowLength))).toEqual(
        Array.from(rgba.subarray(row * rowLength, (row + 1) * rowLength)),
      )
    }
  })

  test('rejects a byte buffer that does not match the dimensions', () => {
    expect(() => encodePng(width, height, new Uint8Array(2))).toThrow()
  })
})

describe('base64', () => {
  test('round-trips arbitrary bytes', () => {
    const bytes = Uint8Array.from([0, 1, 2, 250, 251, 252, 253, 254, 255])

    expect(Array.from(base64ToBytes(bytesToBase64(bytes)))).toEqual(Array.from(bytes))
  })

  test('pads the output like standard base64', () => {
    expect(bytesToBase64(Uint8Array.from([72, 105]))).toBe('SGk=')
    expect(bytesToBase64(Uint8Array.from([72, 105, 33]))).toBe('SGkh')
  })

  test('decodes unpadded input', () => {
    expect(Array.from(base64ToBytes('SGk'))).toEqual([72, 105])
  })

  test('rejects non-base64 characters', () => {
    expect(() => base64ToBytes('SG$k')).toThrow()
  })
})
