import AsyncStorage from '@react-native-async-storage/async-storage'
import { type Ctx } from '@reatom/framework'
import { act } from '@testing-library/react-native'
import { type ListeningHistory } from 'entities/listening-history/@x/player'
import { audioCacheService } from 'entities/offline-cache/@x/player'
import { type PlaylistData } from 'entities/playlist/@x/player'
import { mapAllSermonsResponse } from 'entities/sermon'
import { type AudioPlayerData } from 'entities/sermon/@x/player'
import { type APITypes } from 'shared/api'
import { playlistsMocks, sermonsMocks } from 'shared/api/generated'
import { PLAYER_STARTUP_ATTEMPTS } from 'shared/config'
import { ctx } from 'shared/lib/reatom-ctx'
import { renderHookWithProviders } from 'shared/mocks/renderWithProviders'
import { reportError } from 'shared/model/error-dialog'
import { showInfo } from 'shared/model/info-dialog'
import { isOnlineAtom } from 'shared/model/network'
import {
  currentAudioAtom,
  currentPlaylistAtom,
  durationAtom,
  isPlayingAtom,
  positionAtom,
} from '../model'
import { usePlayNewSermon } from './usePlaySermon'

const ARTWORK_FILE = 'artwork.jpg'
const OTHER_ARTWORK_FILE = 'other-artwork.jpg'
const SECOND_PLAYLIST_ID = 'playlist-2'

const mockPlay = jest.fn().mockResolvedValue(undefined)
const mockReplaceAudio = jest.fn().mockResolvedValue(null)
const mockResumeAfterPause = jest.fn().mockResolvedValue(undefined)
const mockSeekTo = jest.fn().mockResolvedValue(undefined)
const mockSetLockScreenMetadata = jest.fn()
const mockReassertLockScreenMetadata = jest.fn()
const mockGetResumePosition = jest.fn()
const mockRecordPlaybackStart = jest.fn().mockResolvedValue(undefined)
const mockRecordSermonSwitch = jest.fn().mockResolvedValue(undefined)

jest.mock('shared/model/error-dialog', () => ({ reportError: jest.fn() }))

jest.mock('shared/model/info-dialog', () => ({ showInfo: jest.fn() }))

jest.mock('entities/offline-cache/@x/player', () => ({
  audioCacheService: { isCached: jest.fn() },
  getPartialFileUri: jest.fn().mockResolvedValue(null),
}))

const OTHER_SERMON_ID = 'other-sermon'

let dateNowSpy: jest.SpyInstance

jest.mock('./usePlayer', () => ({
  usePlayer: () => ({
    play: mockPlay,
    reassertLockScreenMetadata: mockReassertLockScreenMetadata,
    replaceAudio: mockReplaceAudio,
    resumeAfterPause: mockResumeAfterPause,
    seekTo: mockSeekTo,
    setLockScreenMetadata: mockSetLockScreenMetadata,
  }),
}))

jest.mock('entities/listening-history/@x/player', () => {
  const { atom } = jest.requireActual('@reatom/framework')
  return {
    buildManualPlaylist: jest.requireActual('entities/listening-history/lib/buildManualPlaylist')
      .buildManualPlaylist,
    getEntrySermon: (entry: { playlist: { sermons: unknown[] }; sermon?: unknown }) =>
      entry.sermon ?? entry.playlist.sermons[0],
    getResumePosition: (...args: unknown[]) => mockGetResumePosition(...args),
    historyAtom: atom([], 'mockHistoryAtom'),
    recordPlaybackStartAction: (...args: unknown[]) => mockRecordPlaybackStart(...args),
    recordSermonSwitchAction: (...args: unknown[]) => mockRecordSermonSwitch(...args),
    sermonProgressAtom: atom({}, 'mockSermonProgressAtom'),
  }
})

const mockHistoryAtom = (
  jest.requireMock('entities/listening-history/@x/player') as {
    historyAtom: (ctx: Ctx, v: ListeningHistory) => void
  }
).historyAtom

const SERMON_ID = 'sermon-1'
const AUDIO_URL = 'https://example.com/audio.mp3'
const OTHER_AUDIO_URL = 'https://example.com/other.mp3'
const RESUME_MS = 50000

// RN render + async player deps make several cases run for multiple seconds
// under parallel load; the default 5s Jest timeout is too tight for this suite.
jest.setTimeout(30_000)

const mockSermon = {
  artist: 'Author',
  artwork: ARTWORK_FILE,
  audioUrl: AUDIO_URL,
  id: SERMON_ID,
  title: 'Test Sermon',
}

const mockPlaylist = {
  artwork: ARTWORK_FILE,
  description: 'Test playlist',
  id: 'playlist-1',
  sermons: [],
  title: 'Test Playlist',
}

const PARTIAL_ENTRY = {
  durationMs: 100000,
  lastPlayedAt: Date.now(),
  playlist: mockPlaylist,
  positionMs: RESUME_MS,
  sermon: mockSermon,
}

const COMPLETED_ENTRY = {
  ...PARTIAL_ENTRY,
  positionMs: 100000,
}

const COVER_URL = 'https://example.org/cover.jpg'

// End-to-end fixture: the API returns '' for the sermon's missing artwork and a
// real cover on its playlist; the mapper must normalize '' to null so the
// player can fall back to the playlist cover.
const buildMappedSermonWithCover = () => {
  const coverPlaylist = playlistsMocks.getPlaylistControllerCreateResponseMock({
    artwork: COVER_URL,
    id: 'cover-playlist',
  })
  const apiSermon = sermonsMocks.getSermonControllerFindOneResponseMock({
    artwork: '',
    audioUrl: AUDIO_URL,
    id: SERMON_ID,
    playlists: [coverPlaylist],
  })
  // The response envelope carries no faker content: building it with the
  // generated factory eagerly generates a full discarded sermon graph (~17s).
  const allSermons: APITypes.AllSermonsResponse = {
    count: null,
    nextCursor: null,
    sermons: [apiSermon],
  }
  const sermon = mapAllSermonsResponse(allSermons)[0]
  const cover = sermon.playlists?.[0]
  if (!cover) throw new Error('expected the mapped sermon to keep its playlist')

  return { cover, sermon }
}

const setAtomState = async (opts: {
  currentAudio?: { id: string }
  currentPlaylist?: PlaylistData
  history?: ListeningHistory
  isPlaying?: boolean
  position?: number
}) => {
  await act(async () => {
    if (opts.currentAudio) currentAudioAtom(ctx, opts.currentAudio as AudioPlayerData)
    if (opts.currentPlaylist) currentPlaylistAtom(ctx, opts.currentPlaylist)
    if (opts.history) mockHistoryAtom(ctx, opts.history)
    if (opts.isPlaying !== undefined) isPlayingAtom(ctx, opts.isPlaying)
    if (opts.position !== undefined) positionAtom(ctx, opts.position)
  })
}

describe('usePlayNewSermon', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    dateNowSpy = jest.spyOn(Date, 'now').mockReturnValue(1000)
    mockPlay.mockResolvedValue(undefined)
    mockReplaceAudio.mockResolvedValue(null)
    mockResumeAfterPause.mockResolvedValue(undefined)
    mockSeekTo.mockResolvedValue(undefined)
    mockRecordPlaybackStart.mockResolvedValue(undefined)
    mockRecordSermonSwitch.mockResolvedValue(undefined)
    currentAudioAtom(ctx, null)
    currentPlaylistAtom(ctx, null)
    positionAtom(ctx, 0)
    durationAtom(ctx, 5678)
    isPlayingAtom(ctx, false)
    mockHistoryAtom(ctx, [])
    isOnlineAtom(ctx, true)
    jest.mocked(audioCacheService.isCached).mockResolvedValue(false)
  })

  afterEach(() => {
    dateNowSpy.mockRestore()
  })

  test('returns stable identity across rerenders with same props', async () => {
    const { rerender, result } = await renderHookWithProviders(
      (_props: { trigger: number }) => usePlayNewSermon(),
      { ctx },
    )

    const first = result.current
    rerender({ trigger: 1 })
    expect(result.current).toBe(first)
  })

  test('returns new identity when a dependency changes', async () => {
    const { result } = await renderHookWithProviders(() => usePlayNewSermon(), { ctx })

    const first = result.current
    await act(async () => {
      isOnlineAtom(ctx, false)
    })
    expect(result.current).not.toBe(first)
  })

  test('different sermon → replaceAudio called with resume ms', async () => {
    mockGetResumePosition.mockReturnValue(RESUME_MS)

    const { result } = await renderHookWithProviders(() => usePlayNewSermon(), { ctx })
    await setAtomState({ currentAudio: { id: OTHER_SERMON_ID } })

    await act(async () => {
      await result.current({ playlist: mockPlaylist, sermon: mockSermon })
    })

    expect(mockReplaceAudio).toHaveBeenCalledWith(AUDIO_URL, RESUME_MS)
  })

  test('successful start resets the startup guard so a stuck guard unsticks', async () => {
    const { result } = await renderHookWithProviders(() => usePlayNewSermon(), { ctx })

    await act(async () => {
      await result.current({ playlist: mockPlaylist, sermon: mockSermon })
      await Promise.resolve()
    })

    expect(jest.mocked(AsyncStorage.setItem)).toHaveBeenCalledWith(PLAYER_STARTUP_ATTEMPTS, '0')
  })

  test('different sermon, completed entry → replaceAudio called with 0', async () => {
    mockGetResumePosition.mockReturnValue(0)

    const { result } = await renderHookWithProviders(() => usePlayNewSermon(), { ctx })
    await setAtomState({ currentAudio: { id: OTHER_SERMON_ID } })

    await act(async () => {
      await result.current({ playlist: mockPlaylist, sermon: mockSermon })
    })

    expect(mockReplaceAudio).toHaveBeenCalledWith(AUDIO_URL, 0)
  })

  test('same sermon, completed → seekTo(0)', async () => {
    mockGetResumePosition.mockReturnValue(0)

    const { result } = await renderHookWithProviders(() => usePlayNewSermon(), { ctx })
    await setAtomState({
      currentAudio: { id: SERMON_ID },
      history: [COMPLETED_ENTRY],
    })

    await act(async () => {
      await result.current({ playlist: mockPlaylist, sermon: mockSermon })
    })

    expect(mockSeekTo).toHaveBeenCalledWith(0)
    expect(mockReplaceAudio).not.toHaveBeenCalled()
    expect(mockResumeAfterPause).toHaveBeenCalledWith(AUDIO_URL)
  })

  test('same sermon, mismatch >1s → seekTo(resume)', async () => {
    mockGetResumePosition.mockReturnValue(RESUME_MS)

    const { result } = await renderHookWithProviders(() => usePlayNewSermon(), { ctx })
    await setAtomState({
      currentAudio: { id: SERMON_ID },
      history: [PARTIAL_ENTRY],
      position: RESUME_MS + 5000,
    })

    await act(async () => {
      await result.current({ playlist: mockPlaylist, sermon: mockSermon })
    })

    expect(mockSeekTo).toHaveBeenCalledWith(RESUME_MS)
    expect(mockReplaceAudio).not.toHaveBeenCalled()
  })

  test('same sermon playing, positions match → no seekTo, no replaceAudio', async () => {
    mockGetResumePosition.mockReturnValue(RESUME_MS)

    const { result } = await renderHookWithProviders(() => usePlayNewSermon(), { ctx })
    await setAtomState({
      currentAudio: { id: SERMON_ID },
      history: [PARTIAL_ENTRY],
      position: RESUME_MS + 500,
    })

    await act(async () => {
      await result.current({ playlist: mockPlaylist, sermon: mockSermon })
    })

    expect(mockSeekTo).not.toHaveBeenCalled()
    expect(mockReplaceAudio).not.toHaveBeenCalled()
  })

  test('same sermon already playing → full no-op (no restart, no seek, no history writes)', async () => {
    mockGetResumePosition.mockReturnValue(RESUME_MS)

    const { result } = await renderHookWithProviders(() => usePlayNewSermon(), { ctx })
    await setAtomState({
      currentAudio: { id: SERMON_ID },
      currentPlaylist: mockPlaylist,
      history: [PARTIAL_ENTRY],
      isPlaying: true,
      position: RESUME_MS + 500,
    })

    await act(async () => {
      await result.current({ playlist: mockPlaylist, sermon: mockSermon })
    })

    expect(mockReplaceAudio).not.toHaveBeenCalled()
    expect(mockResumeAfterPause).not.toHaveBeenCalled()
    expect(mockSeekTo).not.toHaveBeenCalled()
    expect(mockPlay).not.toHaveBeenCalled()
    expect(mockSetLockScreenMetadata).not.toHaveBeenCalled()
    expect(mockRecordPlaybackStart).not.toHaveBeenCalled()
    expect(mockRecordSermonSwitch).not.toHaveBeenCalled()
  })

  test('same sermon paused → resume still proceeds', async () => {
    mockGetResumePosition.mockReturnValue(RESUME_MS)

    const { result } = await renderHookWithProviders(() => usePlayNewSermon(), { ctx })
    await setAtomState({
      currentAudio: { id: SERMON_ID },
      history: [PARTIAL_ENTRY],
      isPlaying: false,
      position: RESUME_MS + 500,
    })

    await act(async () => {
      await result.current({ playlist: mockPlaylist, sermon: mockSermon })
    })

    expect(mockResumeAfterPause).toHaveBeenCalledWith(AUDIO_URL)
    expect(mockPlay).not.toHaveBeenCalled()
  })

  test('same sermon playing, different playlist → context/artwork switch without re-playing', async () => {
    const otherPlaylist = {
      ...mockPlaylist,
      artwork: OTHER_ARTWORK_FILE,
      id: SECOND_PLAYLIST_ID,
      title: 'Other Playlist',
    }

    const { result } = await renderHookWithProviders(() => usePlayNewSermon(), { ctx })
    await setAtomState({
      currentAudio: { id: SERMON_ID },
      currentPlaylist: mockPlaylist,
      history: [PARTIAL_ENTRY],
      isPlaying: true,
      position: RESUME_MS + 500,
    })

    await act(async () => {
      await result.current({ playlist: otherPlaylist, sermon: mockSermon })
    })

    expect(ctx.get(currentPlaylistAtom)).toEqual(
      expect.objectContaining({ id: SECOND_PLAYLIST_ID }),
    )
    // The sermon's own artwork wins over the chosen playlist artwork.
    expect(ctx.get(currentAudioAtom)).toEqual(expect.objectContaining({ artwork: ARTWORK_FILE }))
    expect(mockReplaceAudio).not.toHaveBeenCalled()
    expect(mockResumeAfterPause).not.toHaveBeenCalled()
    expect(mockPlay).not.toHaveBeenCalled()
    expect(mockSeekTo).not.toHaveBeenCalled()
    expect(mockReassertLockScreenMetadata).toHaveBeenCalledWith(
      expect.objectContaining({ albumTitle: 'Other Playlist', artworkUrl: ARTWORK_FILE }),
    )
    expect(mockSetLockScreenMetadata).not.toHaveBeenCalled()
    // Playback did not restart, so no playback-start history write (which could
    // reset the recorded position to 0).
    expect(mockRecordPlaybackStart).not.toHaveBeenCalled()
  })

  test('same sermon playing, opened without a playlist → synthetic playlist swap, no restart', async () => {
    mockGetResumePosition.mockReturnValue(RESUME_MS)
    const playlistWithSermon = { ...mockPlaylist, sermons: [mockSermon] }

    const { result } = await renderHookWithProviders(() => usePlayNewSermon(), { ctx })
    await setAtomState({
      currentAudio: { id: SERMON_ID },
      currentPlaylist: playlistWithSermon,
      history: [PARTIAL_ENTRY],
      isPlaying: true,
      position: RESUME_MS + 500,
    })

    await act(async () => {
      await result.current({ sermon: mockSermon })
    })

    // No playlist context → the synthetic single-sermon playlist replaces the
    // previous one (id = sermon id), while playback keeps its position.
    expect(ctx.get(currentPlaylistAtom)).toEqual(
      expect.objectContaining({
        id: SERMON_ID,
        sermons: [expect.objectContaining({ id: SERMON_ID })],
      }),
    )
    expect(mockReplaceAudio).not.toHaveBeenCalled()
    expect(mockResumeAfterPause).not.toHaveBeenCalled()
    expect(mockPlay).not.toHaveBeenCalled()
    expect(mockSeekTo).not.toHaveBeenCalled()
    // Context-only switch: no playback-start history write (would reset position to 0).
    expect(mockRecordPlaybackStart).not.toHaveBeenCalled()
  })

  test('same sermon switch uses the chosen playlist artwork when the sermon has none', async () => {
    const bareSermon = { ...mockSermon, artwork: null }
    const otherPlaylist = { ...mockPlaylist, artwork: OTHER_ARTWORK_FILE, id: SECOND_PLAYLIST_ID }

    const { result } = await renderHookWithProviders(() => usePlayNewSermon(), { ctx })
    await setAtomState({
      currentAudio: { id: SERMON_ID },
      currentPlaylist: mockPlaylist,
      history: [PARTIAL_ENTRY],
      isPlaying: true,
      position: RESUME_MS,
    })

    await act(async () => {
      await result.current({ playlist: otherPlaylist, sermon: bareSermon })
    })

    expect(ctx.get(currentAudioAtom)).toEqual(
      expect.objectContaining({ artwork: OTHER_ARTWORK_FILE }),
    )
  })

  test('same sermon paused, different playlist → playlist switches and resumes', async () => {
    const otherPlaylist = { ...mockPlaylist, id: SECOND_PLAYLIST_ID }

    const { result } = await renderHookWithProviders(() => usePlayNewSermon(), { ctx })
    await setAtomState({
      currentAudio: { id: SERMON_ID },
      currentPlaylist: mockPlaylist,
      history: [PARTIAL_ENTRY],
      isPlaying: false,
      position: RESUME_MS + 500,
    })

    await act(async () => {
      await result.current({ playlist: otherPlaylist, sermon: mockSermon })
    })

    expect(ctx.get(currentPlaylistAtom)).toEqual(
      expect.objectContaining({ id: SECOND_PLAYLIST_ID }),
    )
    expect(mockResumeAfterPause).toHaveBeenCalledWith(AUDIO_URL)
    expect(mockReplaceAudio).not.toHaveBeenCalled()
    expect(mockPlay).not.toHaveBeenCalled()
  })

  test('empty-string sermon artwork falls back to the chosen playlist cover', async () => {
    const { cover, sermon } = buildMappedSermonWithCover()

    const { result } = await renderHookWithProviders(() => usePlayNewSermon(), { ctx })
    await setAtomState({
      currentAudio: { id: SERMON_ID },
      currentPlaylist: mockPlaylist,
      history: [PARTIAL_ENTRY],
      isPlaying: true,
      position: RESUME_MS,
    })

    await act(async () => {
      await result.current({ playlist: cover, sermon })
    })

    expect(ctx.get(currentAudioAtom)).toEqual(expect.objectContaining({ artwork: COVER_URL }))
  })

  test('history snapshot keeps the sermon own artwork instead of the playlist cover', async () => {
    const { cover, sermon } = buildMappedSermonWithCover()

    // Fresh play (no current audio) so `recordPlaybackStart` records the entry.
    const { result } = await renderHookWithProviders(() => usePlayNewSermon(), { ctx })

    await act(async () => {
      await result.current({ playlist: cover, sermon })
    })

    expect(mockRecordPlaybackStart).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ artwork: null }),
      cover,
    )
  })

  test('first play (no old audio) → recordPlaybackStartAction called', async () => {
    mockGetResumePosition.mockReturnValue(0)

    const { result } = await renderHookWithProviders(() => usePlayNewSermon(), { ctx })

    await act(async () => {
      await result.current({ playlist: mockPlaylist, sermon: mockSermon })
    })

    expect(mockRecordPlaybackStart).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ id: SERMON_ID }),
      mockPlaylist,
    )
  })

  test('hydration race: history empty + stored progress → replaceAudio called with 0 (resume missed once)', async () => {
    // History atom is [] (not yet hydrated from storage), so getResumePosition returns 0
    // even though the sermon has stored progress. replaceAudio receives 0 — resume missed once.
    mockGetResumePosition.mockReturnValue(0)

    const { result } = await renderHookWithProviders(() => usePlayNewSermon(), { ctx })

    await setAtomState({
      currentAudio: { id: OTHER_SERMON_ID },
      history: [],
    })

    await act(async () => {
      await result.current({ playlist: mockPlaylist, sermon: mockSermon })
    })

    expect(mockReplaceAudio).toHaveBeenCalledWith(AUDIO_URL, 0)
  })

  test('switching sermon A→B → recordSermonSwitchAction called once with markOldCompleted:false before replaceAudio', async () => {
    mockGetResumePosition.mockReturnValue(RESUME_MS)

    const { result } = await renderHookWithProviders(() => usePlayNewSermon(), { ctx })
    await setAtomState({ currentAudio: { id: OTHER_SERMON_ID } })

    await act(async () => {
      await result.current({ playlist: mockPlaylist, sermon: mockSermon })
    })

    expect(mockRecordSermonSwitch).toHaveBeenCalledTimes(1)
    expect(mockRecordSermonSwitch).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        markOldCompleted: false,
        newAudio: expect.objectContaining({ id: SERMON_ID }),
        oldSermonId: OTHER_SERMON_ID,
      }),
    )
    expect(mockRecordSermonSwitch.mock.invocationCallOrder[0]).toBeLessThan(
      mockReplaceAudio.mock.invocationCallOrder[0],
    )
    expect(mockRecordPlaybackStart).not.toHaveBeenCalled()
  })

  test('same sermon tap → recordSermonSwitchAction NOT called', async () => {
    mockGetResumePosition.mockReturnValue(RESUME_MS)

    const { result } = await renderHookWithProviders(() => usePlayNewSermon(), { ctx })
    await setAtomState({
      currentAudio: { id: SERMON_ID },
      history: [PARTIAL_ENTRY],
      position: RESUME_MS + 500,
    })

    await act(async () => {
      await result.current({ playlist: mockPlaylist, sermon: mockSermon })
    })

    expect(mockRecordSermonSwitch).not.toHaveBeenCalled()
  })

  test('duplicate tap while first is in-flight → single play (suppressed)', async () => {
    mockGetResumePosition.mockReturnValue(RESUME_MS)
    mockReplaceAudio.mockReturnValue(new Promise(() => {}))

    const { result } = await renderHookWithProviders(() => usePlayNewSermon(), { ctx })

    await act(async () => {
      void result.current({ playlist: mockPlaylist, sermon: mockSermon })
    })

    dateNowSpy.mockReturnValue(2001)

    await act(async () => {
      await result.current({ playlist: mockPlaylist, sermon: mockSermon })
    })

    expect(mockReplaceAudio).toHaveBeenCalledTimes(1)
    expect(mockPlay).toHaveBeenCalledTimes(0)
    expect(mockRecordPlaybackStart).toHaveBeenCalledTimes(0)
  })

  test('different sermon while first is in-flight → both proceed', async () => {
    mockGetResumePosition.mockReturnValue(RESUME_MS)

    const { result } = await renderHookWithProviders(() => usePlayNewSermon(), { ctx })

    const otherSermon = { ...mockSermon, id: OTHER_SERMON_ID }

    await act(async () => {
      const firstTap = result.current({ playlist: mockPlaylist, sermon: mockSermon })
      const secondTap = result.current({ playlist: mockPlaylist, sermon: otherSermon })
      await Promise.all([firstTap, secondTap])
    })

    expect(mockReplaceAudio).toHaveBeenCalledTimes(2)
    expect(mockPlay).toHaveBeenCalledTimes(2)
    expect(mockRecordPlaybackStart).toHaveBeenCalledTimes(2)
  })

  test('A→B→A interleave: A#2 suppressed while A#1 in-flight, B proceeds', async () => {
    mockGetResumePosition.mockReturnValue(RESUME_MS)
    mockReplaceAudio.mockReturnValue(new Promise(() => {}))

    const { result } = await renderHookWithProviders(() => usePlayNewSermon(), { ctx })

    const otherSermon = { ...mockSermon, audioUrl: OTHER_AUDIO_URL, id: OTHER_SERMON_ID }

    await act(async () => {
      void result.current({ playlist: mockPlaylist, sermon: mockSermon })
    })

    mockReplaceAudio.mockResolvedValue(null)

    await act(async () => {
      await result.current({ playlist: mockPlaylist, sermon: otherSermon })
    })

    await act(async () => {
      await result.current({ playlist: mockPlaylist, sermon: mockSermon })
    })

    expect(mockReplaceAudio).toHaveBeenCalledTimes(2)
    expect(mockReplaceAudio).toHaveBeenCalledWith(AUDIO_URL, RESUME_MS)
    expect(mockReplaceAudio).toHaveBeenCalledWith(OTHER_AUDIO_URL, RESUME_MS)
    expect(mockPlay).toHaveBeenCalledTimes(1)
  })

  test('failed play clears suppression window → immediate retry proceeds', async () => {
    mockGetResumePosition.mockReturnValue(RESUME_MS)
    mockReplaceAudio.mockRejectedValueOnce(new Error('boom'))

    const { result } = await renderHookWithProviders(() => usePlayNewSermon(), { ctx })

    await act(async () => {
      await expect(result.current({ playlist: mockPlaylist, sermon: mockSermon })).rejects.toThrow(
        'boom',
      )
    })

    await act(async () => {
      await result.current({ playlist: mockPlaylist, sermon: mockSermon })
    })

    expect(mockReplaceAudio).toHaveBeenCalledTimes(1)
    expect(mockSeekTo).toHaveBeenCalledWith(RESUME_MS)
    expect(mockPlay).not.toHaveBeenCalled()
  })

  test('same sermon within 1000ms window after completion → suppressed', async () => {
    mockGetResumePosition.mockReturnValue(RESUME_MS)

    const { result } = await renderHookWithProviders(() => usePlayNewSermon(), { ctx })

    await act(async () => {
      await result.current({ playlist: mockPlaylist, sermon: mockSermon })
    })

    expect(mockReplaceAudio).toHaveBeenCalledTimes(1)

    await act(async () => {
      await result.current({ playlist: mockPlaylist, sermon: mockSermon })
    })

    expect(mockReplaceAudio).toHaveBeenCalledTimes(1)
    expect(mockPlay).toHaveBeenCalledTimes(1)
    expect(mockRecordPlaybackStart).toHaveBeenCalledTimes(1)
  })

  test('same sermon after window expired → plays again', async () => {
    mockGetResumePosition.mockReturnValue(RESUME_MS)

    const { result } = await renderHookWithProviders(() => usePlayNewSermon(), { ctx })

    await act(async () => {
      await result.current({ playlist: mockPlaylist, sermon: mockSermon })
    })

    expect(mockPlay).toHaveBeenCalledTimes(1)

    dateNowSpy.mockReturnValue(2001)

    await act(async () => {
      await result.current({ playlist: mockPlaylist, sermon: mockSermon })
    })

    expect(mockPlay).toHaveBeenCalledTimes(1)
    expect(mockRecordPlaybackStart).toHaveBeenCalledTimes(2)
    expect(mockSeekTo).toHaveBeenCalledWith(RESUME_MS)
    expect(mockResumeAfterPause).toHaveBeenCalledWith(AUDIO_URL)
  })

  describe('offline playback guard', () => {
    const OFFLINE_PLAYBACK_MESSAGE =
      'Невозможно воспроизвести проповедь без интернета, если она не сохранена в офлайн'

    test('offline + uncached → friendly info dialog, no playback state mutation', async () => {
      mockGetResumePosition.mockReturnValue(RESUME_MS)
      isOnlineAtom(ctx, false)
      jest.mocked(audioCacheService.isCached).mockResolvedValue(false)

      const { result } = await renderHookWithProviders(() => usePlayNewSermon(), { ctx })
      await setAtomState({ currentAudio: { id: OTHER_SERMON_ID } })

      await act(async () => {
        await result.current({ playlist: mockPlaylist, sermon: mockSermon })
      })

      expect(showInfo).toHaveBeenCalledWith(OFFLINE_PLAYBACK_MESSAGE)
      expect(reportError).not.toHaveBeenCalled()
      expect(mockReplaceAudio).not.toHaveBeenCalled()
      expect(mockPlay).not.toHaveBeenCalled()
      expect(mockRecordPlaybackStart).not.toHaveBeenCalled()
      // currentAudio untouched — setCurrentAudioAction was never called
      expect(ctx.get(currentAudioAtom)).toEqual({ id: OTHER_SERMON_ID })
    })

    test('offline + cached → playback proceeds normally', async () => {
      mockGetResumePosition.mockReturnValue(RESUME_MS)
      isOnlineAtom(ctx, false)
      jest.mocked(audioCacheService.isCached).mockResolvedValue(true)

      const { result } = await renderHookWithProviders(() => usePlayNewSermon(), { ctx })
      await setAtomState({ currentAudio: { id: OTHER_SERMON_ID } })

      await act(async () => {
        await result.current({ playlist: mockPlaylist, sermon: mockSermon })
      })

      expect(reportError).not.toHaveBeenCalled()
      expect(showInfo).not.toHaveBeenCalled()
      expect(mockReplaceAudio).toHaveBeenCalledWith(AUDIO_URL, RESUME_MS)
      expect(mockPlay).toHaveBeenCalledTimes(1)
    })

    test('online + uncached → playback proceeds normally', async () => {
      mockGetResumePosition.mockReturnValue(RESUME_MS)
      isOnlineAtom(ctx, true)
      jest.mocked(audioCacheService.isCached).mockResolvedValue(false)

      const { result } = await renderHookWithProviders(() => usePlayNewSermon(), { ctx })
      await setAtomState({ currentAudio: { id: OTHER_SERMON_ID } })

      await act(async () => {
        await result.current({ playlist: mockPlaylist, sermon: mockSermon })
      })

      expect(reportError).not.toHaveBeenCalled()
      expect(showInfo).not.toHaveBeenCalled()
      expect(mockReplaceAudio).toHaveBeenCalledWith(AUDIO_URL, RESUME_MS)
      expect(mockPlay).toHaveBeenCalledTimes(1)
    })
  })
})
