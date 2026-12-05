import { BRAND_PLACEHOLDER_BLURHASH } from '../../brand'
import { base64ToBytes } from '../base64'
import { blurhashPreviewSize, blurhashToDataUri } from './blurhashPreview'

const DATA_URI_PREFIX = 'data:image/png;base64,'
const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]
const WIDTH_OFFSET = 16
const HEIGHT_OFFSET = 20

const readUint32 = (bytes: Uint8Array, offset: number) =>
  ((bytes[offset] << 24) |
    (bytes[offset + 1] << 16) |
    (bytes[offset + 2] << 8) |
    bytes[offset + 3]) >>>
  0

const decodeSize = (uri: string) => {
  const bytes = base64ToBytes(uri.slice(DATA_URI_PREFIX.length))

  return {
    bytes,
    height: readUint32(bytes, HEIGHT_OFFSET),
    width: readUint32(bytes, WIDTH_OFFSET),
  }
}

describe('blurhashPreviewSize', () => {
  test('caps the longest side and follows the aspect ratio', () => {
    expect(blurhashPreviewSize(null)).toEqual({ height: 32, width: 48 })
    expect(blurhashPreviewSize(16 / 9)).toEqual({ height: 27, width: 48 })
    expect(blurhashPreviewSize(1 / 2)).toEqual({ height: 48, width: 24 })
  })

  test('falls back to the default for a non-positive ratio', () => {
    expect(blurhashPreviewSize(0)).toEqual({ height: 32, width: 48 })
  })
})

describe('blurhashToDataUri', () => {
  test('decodes a valid hash into a PNG data URI', () => {
    const uri = blurhashToDataUri(BRAND_PLACEHOLDER_BLURHASH)

    expect(uri).toEqual(expect.stringContaining(DATA_URI_PREFIX))
    if (uri === null) throw new Error('expected a decoded data URI')

    const { bytes, height, width } = decodeSize(uri)
    expect(Array.from(bytes.subarray(0, 8))).toEqual(PNG_SIGNATURE)
    expect({ height, width }).toEqual({ height: 32, width: 48 })
  })

  test('decodes at the requested aspect ratio', () => {
    const uri = blurhashToDataUri(BRAND_PLACEHOLDER_BLURHASH, 16 / 9)
    if (uri === null) throw new Error('expected a decoded data URI')

    expect(decodeSize(uri)).toMatchObject({ height: 27, width: 48 })
  })

  test.each([null, '', 'not-a-hash'])('returns null for %p', hash => {
    expect(blurhashToDataUri(hash)).toBeNull()
  })
})
