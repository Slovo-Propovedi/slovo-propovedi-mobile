import { type PlaylistData } from 'entities/playlist/@x/player'
import { type AudioPlayerData, type SermonData } from 'entities/sermon/@x/player'
import { ctx } from 'shared/lib/reatom-ctx'
import { currentAudioAtom, currentPlaylistAtom, isPlayingAtom, positionAtom } from '../model'
import { playNewSermonAsync } from './playNewSermonAsync'
import { type PlayNewSermonDeps } from './playNewSermonTypes'

jest.mock('./playOfflineGuard', () => ({
  guardOfflinePlayback: jest.fn().mockResolvedValue(false),
}))

jest.mock('./startupGuard', () => ({
  resetStartupAttempts: jest.fn().mockResolvedValue(undefined),
}))

jest.mock('entities/listening-history/@x/player', () => {
  const { atom } = jest.requireActual('@reatom/framework')

  return {
    buildManualPlaylist: jest.requireActual('entities/listening-history/lib/buildManualPlaylist')
      .buildManualPlaylist,
    getEntrySermon: jest.requireActual('entities/listening-history/lib/getEntrySermon')
      .getEntrySermon,
    getResumePosition: jest.fn().mockReturnValue(0),
    historyAtom: atom([], 'mockHistoryAtom'),
    sermonProgressAtom: atom({}, 'mockSermonProgressAtom'),
  }
})

const SERMON_ID = 'sermon-1'
const AUDIO_URL = 'https://example.com/audio.mp3'

type MockedDeps = {
  [K in keyof PlayNewSermonDeps]: PlayNewSermonDeps[K] extends (...args: never[]) => unknown
    ? jest.Mock
    : PlayNewSermonDeps[K]
}

const SERMON: SermonData = {
  artist: 'Автор',
  artwork: 'https://example.com/artwork.jpg',
  audioUrl: AUDIO_URL,
  id: SERMON_ID,
  title: 'Проповедь',
}

const PLAYLIST: PlaylistData = {
  artwork: null,
  description: 'Контекст',
  id: 'playlist-1',
  sermons: [],
  title: 'Плейлист',
}

const createDeps = (): MockedDeps => ({
  clearSuppressionOnError: jest.fn(),
  isOnline: true,
  isRepeatTapSuppressed: jest.fn().mockReturnValue(false),
  markPlayFinished: jest.fn(),
  markPlayStarted: jest.fn(),
  play: jest.fn().mockResolvedValue(undefined),
  reassertLockScreenMetadata: jest.fn(),
  recordPlaybackStart: jest.fn().mockResolvedValue(undefined),
  recordSermonSwitch: jest.fn().mockResolvedValue(undefined),
  replaceAudio: jest.fn().mockResolvedValue(undefined),
  resumeAfterPause: jest.fn().mockResolvedValue(undefined),
  seekTo: jest.fn().mockResolvedValue(undefined),
  setCurrentAudio: jest.fn().mockResolvedValue(undefined),
  setCurrentPlaylist: jest.fn().mockResolvedValue(undefined),
  setLockScreenMetadata: jest.fn(),
})

const PLAYING_AUDIO: AudioPlayerData = { ...SERMON, audioUrl: AUDIO_URL }

const setNowPlaying = (opts: {
  audio?: AudioPlayerData
  isPlaying?: boolean
  playlist?: null | PlaylistData
}) => {
  currentAudioAtom(ctx, opts.audio ?? null)
  currentPlaylistAtom(ctx, opts.playlist ?? null)
  isPlayingAtom(ctx, opts.isPlaying ?? false)
  positionAtom(ctx, 0)
}

describe('playNewSermonAsync', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    currentAudioAtom(ctx, null)
    currentPlaylistAtom(ctx, null)
    isPlayingAtom(ctx, false)
    positionAtom(ctx, 0)
  })

  test('without a playlist plays the sermon in a synthetic single-sermon playlist', async () => {
    const deps = createDeps()

    await playNewSermonAsync({ sermon: SERMON }, deps)

    expect(deps.setCurrentPlaylist).toHaveBeenCalledTimes(1)
    const syntheticPlaylist = deps.setCurrentPlaylist.mock.calls[0]?.[0] as PlaylistData
    expect(syntheticPlaylist.id).toBe(SERMON_ID)
    expect(syntheticPlaylist.sermons).toHaveLength(1)
    expect(syntheticPlaylist.sermons[0]?.id).toBe(SERMON_ID)

    expect(deps.replaceAudio).toHaveBeenCalledWith(AUDIO_URL, 0)
    expect(deps.play).toHaveBeenCalledTimes(1)
    expect(deps.recordPlaybackStart).toHaveBeenCalledWith(
      expect.objectContaining({ id: SERMON_ID }),
      syntheticPlaylist,
    )
  })

  test('with a playlist keeps the passed playlist as the context', async () => {
    const deps = createDeps()

    await playNewSermonAsync({ playlist: PLAYLIST, sermon: SERMON }, deps)

    expect(deps.setCurrentPlaylist).toHaveBeenCalledTimes(1)
    expect(deps.setCurrentPlaylist).toHaveBeenCalledWith(PLAYLIST)
    expect(deps.play).toHaveBeenCalledTimes(1)
    expect(deps.recordPlaybackStart).toHaveBeenCalledWith(
      expect.objectContaining({ id: SERMON_ID }),
      PLAYLIST,
    )
  })

  test('the Issue #99 no-op still applies with an explicit playlist', async () => {
    const deps = createDeps()
    setNowPlaying({ audio: PLAYING_AUDIO, isPlaying: true, playlist: PLAYLIST })

    await playNewSermonAsync({ playlist: PLAYLIST, sermon: SERMON }, deps)

    expect(deps.markPlayStarted).not.toHaveBeenCalled()
    expect(deps.setCurrentPlaylist).not.toHaveBeenCalled()
    expect(deps.replaceAudio).not.toHaveBeenCalled()
    expect(deps.play).not.toHaveBeenCalled()
  })
})
