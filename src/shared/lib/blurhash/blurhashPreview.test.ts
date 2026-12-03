import { BRAND_PLACEHOLDER_BLURHASH } from '../../brand'
import { base64ToBytes } from '../base64'
import { blurhashToDataUri } from './blurhashPreview'

const DATA_URI_PREFIX = 'data:image/png;base64,'
const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]

describe('blurhashToDataUri', () => {
  test('decodes a valid hash into a PNG data URI', () => {
    const uri = blurhashToDataUri(BRAND_PLACEHOLDER_BLURHASH)

    expect(uri).toEqual(expect.stringContaining(DATA_URI_PREFIX))
    if (uri === null) throw new Error('expected a decoded data URI')

    const bytes = base64ToBytes(uri.slice(DATA_URI_PREFIX.length))
    expect(Array.from(bytes.subarray(0, 8))).toEqual(PNG_SIGNATURE)
  })

  test.each([null, '', 'not-a-hash'])('returns null for %p', hash => {
    expect(blurhashToDataUri(hash)).toBeNull()
  })
})
