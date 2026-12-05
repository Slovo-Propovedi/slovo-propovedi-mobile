import { resolveArtworkBlurhash } from './resolveArtworkBlurhash'

const createCover = (blurhash: null | string) => ({
  blurhash,
  bottomColor: null,
  primaryColor: null,
})

describe('resolveArtworkBlurhash', () => {
  test('prefers the nested sermon cover hash over the flat sermon hash', () => {
    expect(
      resolveArtworkBlurhash(
        { artworkBlurhash: 'AUDIO_FLAT', cover: createCover('AUDIO_COVER') },
        { artworkBlurhash: 'PLAYLIST_FLAT', cover: createCover('PLAYLIST_COVER') },
      ),
    ).toBe('AUDIO_COVER')
  })

  test('falls back to the flat sermon hash when the sermon cover is null', () => {
    expect(
      resolveArtworkBlurhash(
        { artworkBlurhash: 'AUDIO_FLAT', cover: null },
        { artworkBlurhash: 'PLAYLIST_FLAT', cover: createCover('PLAYLIST_COVER') },
      ),
    ).toBe('AUDIO_FLAT')
  })

  test('falls back to the playlist cover hash when both sermon sources are absent', () => {
    expect(
      resolveArtworkBlurhash(
        { artworkBlurhash: null, cover: null },
        { artworkBlurhash: 'PLAYLIST_FLAT', cover: createCover('PLAYLIST_COVER') },
      ),
    ).toBe('PLAYLIST_COVER')
  })

  test('falls back to the flat playlist hash when its cover is null', () => {
    expect(
      resolveArtworkBlurhash(
        { artworkBlurhash: undefined, cover: undefined },
        { artworkBlurhash: 'PLAYLIST_FLAT', cover: null },
      ),
    ).toBe('PLAYLIST_FLAT')
  })

  test('keeps the artwork grey when neither source has a hash', () => {
    expect(
      resolveArtworkBlurhash(
        { artworkBlurhash: null, cover: createCover(null) },
        { artworkBlurhash: null, cover: createCover(null) },
      ),
    ).toBeNull()
    expect(resolveArtworkBlurhash({ artworkBlurhash: undefined }, null)).toBeUndefined()
  })
})
