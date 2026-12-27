import { type ListeningHistoryEntry } from 'entities/listening-history'
import { type PlaylistData } from 'entities/playlist'
import { type AudioPlayerData } from 'entities/sermon'
import { blurhashPreviewSize } from 'shared/lib/blurhash/blurhashPreview'
import { buildArtworkPrewarmTargets, PREWARM_HISTORY_LIMIT } from './buildArtworkPrewarmTargets'
import { resolveArtworkBlurhash } from './resolveArtworkBlurhash'

const makeCover = (blurhash: string, imageWidth: null | number, imageHeight: null | number) => ({
  blurhash,
  bottomColor: null,
  imageHeight,
  imageWidth,
  primaryColor: null,
})

const makeAudio = (
  blurhash: string,
  imageWidth: null | number = 1000,
  imageHeight: null | number = 500,
): AudioPlayerData => ({
  artist: 'Автор',
  artwork: 'https://example.com/sermon.jpg',
  audioUrl: 'https://example.com/sermon.mp3',
  cover: makeCover(blurhash, imageWidth, imageHeight),
  id: 'sermon-1',
  title: 'Проповедь',
})

const makePlaylist = (
  blurhash: string,
  imageWidth: null | number = 300,
  imageHeight: null | number = 300,
): PlaylistData => ({
  artwork: 'https://example.com/playlist.jpg',
  cover: makeCover(blurhash, imageWidth, imageHeight),
  id: 'playlist-1',
  sermons: [],
  title: 'Плейлист',
})

const makeEntry = ({
  blurhash,
  imageHeight,
  imageWidth,
  sermonArtwork,
}: {
  blurhash: string
  imageHeight: null | number
  imageWidth: null | number
  sermonArtwork: null | string
}): ListeningHistoryEntry => ({
  durationMs: 1000,
  lastPlayedAt: 1_700_000_000_000,
  playlist: makePlaylist(`P-${blurhash}`, imageWidth, imageHeight),
  positionMs: 0,
  sermon: {
    artist: 'Автор',
    artwork: sermonArtwork,
    audioUrl: 'https://example.com/sermon.mp3',
    cover: makeCover(blurhash, imageWidth, imageHeight),
    id: `sermon-${blurhash}`,
    title: 'Проповедь',
  },
})

const keyOf = (hash: string, aspectRatio: number) => {
  const { height, width } = blurhashPreviewSize(aspectRatio)

  return `${hash}|${width}x${height}`
}

describe('buildArtworkPrewarmTargets', () => {
  test('covers the fullscreen backdrop hash at the square shape the backdrop paints', () => {
    const audio = makeAudio('AUDIO', 1000, 500)
    const playlist = makePlaylist('PLAYLIST', 300, 300)
    const backdropHash = resolveArtworkBlurhash(audio, playlist)
    const targets = buildArtworkPrewarmTargets({ audio, history: [], playlist })

    // The persistent cover / backdrop share resolveArtworkBlurhash; the first
    // prewarm target decodes exactly that hash at the square shape.
    expect(backdropHash).toBe('AUDIO')
    if (!backdropHash) throw new Error('missing backdrop hash')
    expect(targets[0]).toEqual({
      aspectRatio: 1,
      hash: backdropHash,
      key: keyOf(backdropHash, 1),
    })
  })

  test('covers the playlist-fallback backdrop hash when the sermon has none', () => {
    const audio = { ...makeAudio('IGNORED', 1000, 500), artworkBlurhash: null, cover: null }
    const playlist = makePlaylist('PLAYLIST-COVER', 300, 300)
    const backdropHash = resolveArtworkBlurhash(audio, playlist)
    const targets = buildArtworkPrewarmTargets({ audio, history: [], playlist })

    expect(backdropHash).toBe('PLAYLIST-COVER')
    if (!backdropHash) throw new Error('missing backdrop hash')
    expect(targets[0]).toEqual({
      aspectRatio: 1,
      hash: backdropHash,
      key: keyOf(backdropHash, 1),
    })
  })

  test('prioritizes the current track cover, its playlist hash, then history covers', () => {
    const history = [
      makeEntry({
        blurhash: 'H1',
        imageHeight: 200,
        imageWidth: 100,
        sermonArtwork: 'https://example.com/h1.jpg',
      }),
      makeEntry({
        blurhash: 'H2',
        imageHeight: 300,
        imageWidth: 200,
        sermonArtwork: null,
      }),
    ]

    const targets = buildArtworkPrewarmTargets({
      audio: makeAudio('AUDIO'),
      history,
      playlist: makePlaylist('PLAYLIST'),
    })

    expect(targets.map(target => target.hash)).toEqual([
      'AUDIO',
      'AUDIO',
      'PLAYLIST',
      'H1',
      'H1',
      'H2',
      'H2',
    ])
    expect(targets.map(target => target.aspectRatio)).toEqual([1, 2, 1, 0.5, 1, 2 / 3, 1])
  })

  test('dedupes identical hash and shape targets', () => {
    const targets = buildArtworkPrewarmTargets({
      audio: makeAudio('SAME', 100, 100),
      history: [],
      playlist: makePlaylist('SAME', 100, 100),
    })

    expect(targets).toHaveLength(1)
    expect(targets[0]).toEqual({
      aspectRatio: 1,
      hash: 'SAME',
      key: keyOf('SAME', 1),
    })
  })

  test('bounds the history fan-out to the most recent entries', () => {
    const history = Array.from({ length: PREWARM_HISTORY_LIMIT + 5 }, (_, index) =>
      makeEntry({
        blurhash: `H${index}`,
        imageHeight: 100,
        imageWidth: 100,
        sermonArtwork: null,
      }),
    )

    const targets = buildArtworkPrewarmTargets({ audio: null, history, playlist: null })

    expect(targets).toHaveLength(PREWARM_HISTORY_LIMIT)
    expect(new Set(targets.map(target => target.hash)).size).toBe(PREWARM_HISTORY_LIMIT)
  })

  test('falls back to a square shape when the cover dimensions are unknown', () => {
    const targets = buildArtworkPrewarmTargets({
      audio: makeAudio('NO-DIMS', null, null),
      history: [],
      playlist: null,
    })

    expect(targets).toEqual([{ aspectRatio: 1, hash: 'NO-DIMS', key: keyOf('NO-DIMS', 1) }])
  })

  test('returns an empty list without any artwork source', () => {
    expect(buildArtworkPrewarmTargets({ audio: null, history: [], playlist: null })).toEqual([])
  })
})
