jest.mock('../../lib/blurhash/blurhashPreview', () => ({
  blurhashPreviewSize: jest.fn((aspectRatio: null | number) =>
    aspectRatio === null
      ? { height: 32, width: 48 }
      : { height: Math.round(48 / aspectRatio), width: 48 },
  ),
  blurhashToDataUri: jest.fn(() => 'data:image/png;base64,stub'),
}))

import { blurhashToDataUri } from '../../lib/blurhash/blurhashPreview'
import { getBlurhashPlaceholder } from './blurhashPlaceholder'

const mockedBlurhashToDataUri = blurhashToDataUri as jest.MockedFunction<typeof blurhashToDataUri>

describe('getBlurhashPlaceholder', () => {
  beforeEach(() => {
    mockedBlurhashToDataUri.mockClear()
  })

  test('decodes a hash at the requested container aspect', () => {
    mockedBlurhashToDataUri.mockReturnValueOnce('data:image/png;base64,decoded')

    expect(getBlurhashPlaceholder('hash:decode', 1)).toBe('data:image/png;base64,decoded')
    expect(mockedBlurhashToDataUri).toHaveBeenCalledWith('hash:decode', 1)
  })

  test('decodes each hash and aspect once and serves later calls from the cache', () => {
    getBlurhashPlaceholder('hash:cached', 1)
    getBlurhashPlaceholder('hash:cached', 1)

    expect(mockedBlurhashToDataUri).toHaveBeenCalledTimes(1)
  })

  test('caches the same hash separately for a different container aspect', () => {
    const hash = 'hash:shapes'

    getBlurhashPlaceholder(hash, 1)
    getBlurhashPlaceholder(hash, 2)
    getBlurhashPlaceholder(hash, 2)

    expect(mockedBlurhashToDataUri).toHaveBeenCalledTimes(2)
  })

  test('returns null without decoding when the hash or aspect is absent', () => {
    expect(getBlurhashPlaceholder(null, 1)).toBeNull()
    expect(getBlurhashPlaceholder(undefined, 1)).toBeNull()
    expect(getBlurhashPlaceholder('hash:no-aspect', null)).toBeNull()
    expect(mockedBlurhashToDataUri).not.toHaveBeenCalled()
  })

  test('returns null for a corrupt hash and remembers the failure per aspect', () => {
    mockedBlurhashToDataUri.mockReturnValueOnce(null)

    expect(getBlurhashPlaceholder('hash:corrupt', 1)).toBeNull()
    expect(getBlurhashPlaceholder('hash:corrupt', 1)).toBeNull()
    expect(mockedBlurhashToDataUri).toHaveBeenCalledTimes(1)
  })

  test('evicts the least recently used decode past the cache ceiling', () => {
    const oldestHash = 'hash:lru-oldest'
    const newestHash = 'hash:lru-newest'

    // One oldest entry followed by a full cache worth of newer ones: the oldest
    // is pushed out no matter what earlier tests left in the shared cache.
    getBlurhashPlaceholder(oldestHash, 1)
    for (let index = 0; index < 128; index += 1) getBlurhashPlaceholder(`hash:lru-${index}`, 1)

    getBlurhashPlaceholder(newestHash, 1)

    mockedBlurhashToDataUri.mockClear()

    getBlurhashPlaceholder(oldestHash, 1)
    expect(mockedBlurhashToDataUri).toHaveBeenCalledTimes(1)

    mockedBlurhashToDataUri.mockClear()

    getBlurhashPlaceholder(newestHash, 1)
    expect(mockedBlurhashToDataUri).not.toHaveBeenCalled()
  })
})
