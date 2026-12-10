import { type SermonShape } from 'shared/model'
import { resolveSermonCover } from './resolveSermonCover'

const COVER = {
  blurhash: 'LEHV6nWB2yk8pyo0adR*.7kCMdnj',
  bottomColor: '#123456',
  imageHeight: 1000,
  imageWidth: 1000,
  primaryColor: '#654321',
}

const buildSermon = (overrides: Partial<SermonShape> = {}): SermonShape => ({
  artist: 'Автор',
  artwork: 'https://example.com/artwork.jpg',
  cover: COVER,
  id: 'sermon-1',
  title: 'Проповедь',
  ...overrides,
})

describe('resolveSermonCover', () => {
  test('falls back to the sermon cover when the row shows the sermon artwork', () => {
    const sermon = buildSermon()

    expect(resolveSermonCover(sermon.artwork, sermon)).toBe(COVER)
  })

  test('returns undefined when the row shows a foreign image', () => {
    const sermon = buildSermon()

    expect(resolveSermonCover('https://example.com/playlist.jpg', sermon)).toBeUndefined()
  })

  test('returns undefined when the row has no artwork', () => {
    expect(resolveSermonCover(null, buildSermon())).toBeUndefined()
    expect(resolveSermonCover(undefined, buildSermon())).toBeUndefined()
  })

  test('returns undefined when the row has no sermon', () => {
    expect(resolveSermonCover('https://example.com/artwork.jpg', undefined)).toBeUndefined()
  })
})
