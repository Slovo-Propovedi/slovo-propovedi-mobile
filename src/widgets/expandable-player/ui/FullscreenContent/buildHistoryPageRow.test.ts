import { type ListeningHistoryEntry } from 'entities/listening-history'
import { buildHistoryPageRow } from './buildHistoryPageRow'

const SERMON_COVER = {
  blurhash: 'sermon-blurhash',
  bottomColor: null,
  imageHeight: 200,
  imageWidth: 100,
  primaryColor: '#111111',
} as const

const PLAYLIST_COVER = {
  blurhash: 'playlist-blurhash',
  bottomColor: null,
  imageHeight: 300,
  imageWidth: 200,
  primaryColor: '#222222',
} as const

const makeEntry = ({
  sermonArtwork,
  sermonCover,
}: {
  sermonArtwork: null | string
  sermonCover?: null | typeof SERMON_COVER
}): ListeningHistoryEntry => ({
  durationMs: 1000,
  lastPlayedAt: 1_700_000_000_000,
  playlist: {
    artwork: 'https://example.com/playlist.jpg',
    cover: PLAYLIST_COVER,
    id: 'playlist-1',
    sermons: [],
    title: 'Плейлист',
  },
  positionMs: 0,
  sermon: {
    artist: 'Автор',
    artwork: sermonArtwork,
    audioUrl: 'https://example.com/sermon.mp3',
    cover: sermonCover,
    id: 'sermon-1',
    title: 'Проповедь',
  },
})

describe('buildHistoryPageRow', () => {
  test('uses the sermon cover blurhash and aspect when the sermon has its own artwork', () => {
    const row = buildHistoryPageRow(
      makeEntry({ sermonArtwork: 'https://example.com/sermon.jpg', sermonCover: SERMON_COVER }),
    )

    expect(row?.cover).toEqual(SERMON_COVER)
    expect(row?.item.artwork).toBe('https://example.com/sermon.jpg')
    expect(row?.item.blurhash).toBe(SERMON_COVER.blurhash)
  })

  test('falls back to the playlist cover and artwork when the sermon has no artwork', () => {
    const row = buildHistoryPageRow(makeEntry({ sermonArtwork: null, sermonCover: undefined }))

    expect(row?.cover).toEqual(PLAYLIST_COVER)
    expect(row?.item.artwork).toBe('https://example.com/playlist.jpg')
    expect(row?.item.blurhash).toBe(PLAYLIST_COVER.blurhash)
  })
})
