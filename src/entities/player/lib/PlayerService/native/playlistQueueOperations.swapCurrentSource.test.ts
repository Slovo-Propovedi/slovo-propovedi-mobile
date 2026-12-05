import { type AudioPlaylist } from 'expo-audio'
import { type AudioPlayerData } from 'entities/sermon/@x/player'
import { createPlaylistEngineState, type PlaylistEngineState } from './playlistEngineState'
import { swapCurrentSource } from './playlistQueueOperations'

jest.mock('expo-audio', () => ({ createAudioPlaylist: jest.fn() }))

jest.mock('entities/offline-cache/@x/player', () => ({ PART_SUFFIX: '.cache.mp3' }))

jest.mock('shared/model/error-dialog', () => ({ reportError: jest.fn() }))

jest.mock('./awaitPlaylistLoaded', () => ({ awaitPlaylistLoaded: jest.fn() }))

jest.mock('./LockScreenControls', () => ({
  lockScreenControls: { clear: jest.fn() },
}))

jest.mock('./partialDuration', () => ({ applyPartialDuration: jest.fn() }))

jest.mock('./playlistEngineControls', () => ({
  destroyPlaylistNative: jest.fn(),
  seekPlaylist: jest.fn(),
  skipPlaylistTo: jest.fn(),
}))

jest.mock('./playlistEngineListeners', () => ({ attachPlaylistListeners: jest.fn() }))

jest.mock('./playlistQueueLifecycle', () => ({ releasePlaylist: jest.fn() }))

const NETWORK_A = 'https://example.com/a.mp3'
const NETWORK_B = 'https://example.com/b.mp3'
const NETWORK_C = 'https://example.com/c.mp3'
const CACHED_B = 'file:///data/cache/b.mp3'

// Mirrors the pinned web AudioPlaylist index math: insert at/before the current
// index shifts the real current item forward; removing the current index makes
// the item now sitting there (the freshly inserted source) current.
const createFakePlaylist = (uris: string[], startIndex: number) => {
  const sources = uris.map(uri => ({ uri }))
  let currentIndex = startIndex
  return {
    get currentIndex() {
      return currentIndex
    },
    currentTime: 42,
    insert: (source: { uri: string }, at: number) => {
      sources.splice(at, 0, source)
      if (at <= currentIndex) currentIndex++
    },
    remove: (at: number) => {
      sources.splice(at, 1)
      if (at === currentIndex) currentIndex = Math.min(currentIndex, sources.length - 1)
      else if (at < currentIndex) currentIndex--
    },
    seekTo: jest.fn().mockResolvedValue(undefined),
    sources,
  }
}

const createTrack = (audioUrl: string): AudioPlayerData => ({
  artist: 'Author',
  artwork: null,
  audioUrl,
  id: audioUrl,
  title: audioUrl,
})

const createState = (playlist: ReturnType<typeof createFakePlaylist>): PlaylistEngineState => {
  const state = createPlaylistEngineState()
  state.playlist = playlist as unknown as AudioPlaylist
  state.audioTracks = [createTrack(NETWORK_A), createTrack(NETWORK_B), createTrack(NETWORK_C)]
  state.sources = [NETWORK_A, NETWORK_B, NETWORK_C]
  state.currentSourceUri = NETWORK_B
  return state
}

describe('swapCurrentSource', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    jest.spyOn(console, 'error').mockImplementation(() => {})
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  test('swapCurrentSource keeps the current track on the swapped source', async () => {
    const playlist = createFakePlaylist([NETWORK_A, NETWORK_B, NETWORK_C], 1)
    const state = createState(playlist)

    const swapped = await swapCurrentSource(state, CACHED_B)

    expect(swapped).toBe(true)
    expect(playlist.currentIndex).toBe(1)
    expect(playlist.sources[playlist.currentIndex]?.uri).toBe(CACHED_B)
  })

  test('swapCurrentSource updates the tracked source slot', async () => {
    const playlist = createFakePlaylist([NETWORK_A, NETWORK_B, NETWORK_C], 1)
    const state = createState(playlist)

    await swapCurrentSource(state, CACHED_B)

    expect(state.sources[1]).toBe(CACHED_B)
    expect(state.currentSourceUri).toBe(CACHED_B)
  })
})
