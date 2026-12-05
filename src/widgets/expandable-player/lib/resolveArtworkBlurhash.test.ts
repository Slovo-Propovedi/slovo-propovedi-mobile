import { resolveArtworkBlurhash } from './resolveArtworkBlurhash'

describe('resolveArtworkBlurhash', () => {
  test('prefers the sermon hash', () => {
    expect(
      resolveArtworkBlurhash(
        { artworkBlurhash: 'AUDIO_HASH' },
        { artworkBlurhash: 'PLAYLIST_HASH' },
      ),
    ).toBe('AUDIO_HASH')
  })

  test('falls back to the playlist hash when the sermon has none', () => {
    expect(
      resolveArtworkBlurhash({ artworkBlurhash: null }, { artworkBlurhash: 'PLAYLIST_HASH' }),
    ).toBe('PLAYLIST_HASH')
  })

  test('keeps the artwork grey when neither source has a hash', () => {
    expect(resolveArtworkBlurhash({ artworkBlurhash: null }, { artworkBlurhash: null })).toBeNull()
    expect(resolveArtworkBlurhash({ artworkBlurhash: undefined }, null)).toBeUndefined()
  })
})
