import { type Ctx } from '@reatom/framework'
import { act } from '@testing-library/react-native'
import { type ListeningHistory } from 'entities/listening-history/@x/player'
import { type PlaylistData } from 'entities/playlist/@x/player'
import { type AudioPlayerData } from 'entities/sermon/@x/player'
import { ctx } from 'shared/lib/reatom-ctx'
import { mockConsole } from 'shared/mocks'
import { renderHookWithProviders } from 'shared/mocks/renderWithProviders'
import { isOnlineAtom } from 'shared/model/network'
import { currentAudioAtom, positionAtom, RepeatMode, repeatModeAtom } from '../../model'
import { trackToggleNoticeAtom } from '../../trackToggleNotice'
import { usePlayerToggleTrack } from './usePlayerToggleTrack'

const PREV_SERMON_ID = 'sermon-prev'
const CURRENT_SERMON_ID = 'sermon-current'
const NEXT_SERMON_ID = 'sermon-next'
const NEXT_SERMON_TITLE = 'Next Sermon'

const mockPlay = jest.fn().mockResolvedValue(undefined)
const mockReplaceAudio = jest.fn().mockResolvedValue(null)
const mockSeekTo = jest.fn().mockResolvedValue(undefined)
const mockSetCurrentAudio = jest.fn().mockResolvedValue(undefined)
const mockSetLockScreenMetadata = jest.fn()
const mockGetResumePosition = jest.fn().mockReturnValue(0)
const mockRecordSermonSwitch = jest.fn().mockResolvedValue(undefined)
const mockSavePlaybackProgress = jest.fn().mockResolvedValue(undefined)
const mockReportError = jest.fn()
const mockGuardOfflinePlayback = jest.fn().mockResolvedValue(false)

jest.mock('shared/model/error-dialog', () => ({
  reportError: (...args: unknown[]) => mockReportError(...args),
}))

jest.mock('../../lib/playOfflineGuard', () => ({
  guardOfflinePlayback: (...args: unknown[]) => mockGuardOfflinePlayback(...args),
}))

jest.mock('entities/listening-history/@x/player', () => {
  const { atom } = jest.requireActual('@reatom/framework')
  return {
    getResumePosition: (...args: unknown[]) => mockGetResumePosition(...args),
    historyAtom: atom([], 'mockHistoryAtom'),
    recordSermonSwitchAction: (...args: unknown[]) => mockRecordSermonSwitch(...args),
    sermonProgressAtom: atom({}, 'mockSermonProgressAtom'),
  }
})

jest.mock('../../lib/playbackProgress', () => ({
  savePlaybackProgress: (...args: unknown[]) => mockSavePlaybackProgress(...args),
}))

const mockHistoryAtom = (
  jest.requireMock('entities/listening-history/@x/player') as {
    historyAtom: (ctx: Ctx, v: ListeningHistory) => void
  }
).historyAtom

const AUDIO_URL = 'https://example.com/audio.mp3'
const NEXT_AUDIO_URL = 'https://example.com/audio-next.mp3'
const PREV_AUDIO_URL = 'https://example.com/audio-prev.mp3'
const RESUME_MS = 50000

const mockPlaylist: PlaylistData = {
  artwork: 'artwork.jpg',
  id: 'playlist-1',
  sermons: [
    {
      artist: 'Author Prev',
      artwork: 'prev.jpg',
      audioUrl: PREV_AUDIO_URL,
      id: PREV_SERMON_ID,
      title: 'Prev Sermon',
    },
    {
      artist: 'Author Current',
      artwork: 'current.jpg',
      audioUrl: AUDIO_URL,
      id: CURRENT_SERMON_ID,
      title: 'Current Sermon',
    },
    {
      artist: 'Author Next',
      artwork: 'next.jpg',
      audioUrl: NEXT_AUDIO_URL,
      id: NEXT_SERMON_ID,
      title: NEXT_SERMON_TITLE,
    },
  ],
  title: 'Test Playlist',
}

const setAtomState = async (opts: {
  currentAudio?: { id: string }
  history?: ListeningHistory
  isOnline?: boolean
  position?: number
  repeatMode?: RepeatMode
}) => {
  await act(async () => {
    if (opts.currentAudio) currentAudioAtom(ctx, opts.currentAudio as AudioPlayerData)
    if (opts.history) mockHistoryAtom(ctx, opts.history)
    if (opts.isOnline !== undefined) isOnlineAtom(ctx, opts.isOnline)
    if (opts.position !== undefined) positionAtom(ctx, opts.position)
    if (opts.repeatMode !== undefined) repeatModeAtom(ctx, opts.repeatMode)
  })
}

const defaultProps = {
  currentPlaylist: mockPlaylist,
  hasValidPlaylist: true,
  index: 1, // sermon-current is at index 1
  play: mockPlay,
  replaceAudio: mockReplaceAudio,
  seekTo: mockSeekTo,
  setCurrentAudio: mockSetCurrentAudio,
  setLockScreenMetadata: mockSetLockScreenMetadata,
}

describe('usePlayerToggleTrack', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockPlay.mockResolvedValue(undefined)
    mockReplaceAudio.mockResolvedValue(null)
    mockSeekTo.mockResolvedValue(undefined)
    mockSetCurrentAudio.mockResolvedValue(undefined)
    mockGetResumePosition.mockReturnValue(0)
    mockRecordSermonSwitch.mockResolvedValue(undefined)
    mockSavePlaybackProgress.mockResolvedValue(undefined)
    mockReportError.mockClear()
    mockGuardOfflinePlayback.mockResolvedValue(false)
    currentAudioAtom(ctx, null)
    positionAtom(ctx, 0)
    mockHistoryAtom(ctx, [])
    repeatModeAtom(ctx, RepeatMode.Off)
    isOnlineAtom(ctx, true)
    trackToggleNoticeAtom(ctx, null)
  })

  test('next → replaceAudio called with resume ms from history', async () => {
    mockGetResumePosition.mockReturnValue(RESUME_MS)

    const { result } = await renderHookWithProviders(() => usePlayerToggleTrack(defaultProps), {
      ctx,
    })
    await setAtomState({ currentAudio: { id: CURRENT_SERMON_ID } })

    await act(async () => {
      await result.current('next')
    })

    expect(mockReplaceAudio).toHaveBeenCalledWith(NEXT_AUDIO_URL, RESUME_MS)
    expect(mockSavePlaybackProgress).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        positionMs: RESUME_MS,
        sermonId: NEXT_SERMON_ID,
      }),
    )
  })

  test('next → no history → replaceAudio called with 0', async () => {
    mockGetResumePosition.mockReturnValue(0)

    const { result } = await renderHookWithProviders(() => usePlayerToggleTrack(defaultProps), {
      ctx,
    })
    await setAtomState({ currentAudio: { id: CURRENT_SERMON_ID } })

    await act(async () => {
      await result.current('next')
    })

    expect(mockReplaceAudio).toHaveBeenCalledWith(NEXT_AUDIO_URL, 0)
  })

  test('prev → replaceAudio called with resume ms from history', async () => {
    mockGetResumePosition.mockReturnValue(RESUME_MS)

    const { result } = await renderHookWithProviders(() => usePlayerToggleTrack(defaultProps), {
      ctx,
    })
    await setAtomState({ currentAudio: { id: CURRENT_SERMON_ID } })

    await act(async () => {
      await result.current('prev')
    })

    expect(mockReplaceAudio).toHaveBeenCalledWith(PREV_AUDIO_URL, RESUME_MS)
  })

  test('next → old track different from new → recordSermonSwitchAction called', async () => {
    mockGetResumePosition.mockReturnValue(0)

    const { result } = await renderHookWithProviders(() => usePlayerToggleTrack(defaultProps), {
      ctx,
    })
    await setAtomState({
      currentAudio: { id: CURRENT_SERMON_ID },
      position: 30000,
    })

    await act(async () => {
      await result.current('next')
    })

    expect(mockRecordSermonSwitch).toHaveBeenCalledTimes(1)
    expect(mockRecordSermonSwitch).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        markOldCompleted: false,
        newAudio: expect.objectContaining({ id: NEXT_SERMON_ID }),
        oldPositionMs: 30000,
        oldSermonId: CURRENT_SERMON_ID,
      }),
    )
    expect(mockSavePlaybackProgress).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        positionMs: 0,
        sermonId: NEXT_SERMON_ID,
      }),
    )
  })

  test('next → no old audio → recordSermonSwitchAction NOT called', async () => {
    const { result } = await renderHookWithProviders(() => usePlayerToggleTrack(defaultProps), {
      ctx,
    })
    // currentAudio stays null from beforeEach

    await act(async () => {
      await result.current('next')
    })

    expect(mockRecordSermonSwitch).not.toHaveBeenCalled()
    expect(mockSavePlaybackProgress).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        positionMs: 0,
        sermonId: NEXT_SERMON_ID,
      }),
    )
  })

  test('next → setCurrentAudio called with new audio', async () => {
    const { result } = await renderHookWithProviders(() => usePlayerToggleTrack(defaultProps), {
      ctx,
    })

    await act(async () => {
      await result.current('next')
    })

    expect(mockSetCurrentAudio).toHaveBeenCalledWith(
      expect.objectContaining({
        artwork: mockPlaylist.artwork,
        audioUrl: NEXT_AUDIO_URL,
        id: NEXT_SERMON_ID,
        title: NEXT_SERMON_TITLE,
      }),
    )
  })

  test('next → setLockScreenMetadata called with playlist title', async () => {
    const { result } = await renderHookWithProviders(() => usePlayerToggleTrack(defaultProps), {
      ctx,
    })

    await act(async () => {
      await result.current('next')
    })

    expect(mockSetLockScreenMetadata).toHaveBeenCalledWith({
      albumTitle: mockPlaylist.title,
      artist: 'Author Next',
      artworkUrl: mockPlaylist.artwork,
      title: NEXT_SERMON_TITLE,
    })
  })

  test('prev → recordSermonSwitchAction called with old track', async () => {
    mockGetResumePosition.mockReturnValue(0)

    const { result } = await renderHookWithProviders(() => usePlayerToggleTrack(defaultProps), {
      ctx,
    })
    await setAtomState({
      currentAudio: { id: CURRENT_SERMON_ID },
      position: 20000,
    })

    await act(async () => {
      await result.current('prev')
    })

    expect(mockRecordSermonSwitch).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        markOldCompleted: false,
        newAudio: expect.objectContaining({ id: PREV_SERMON_ID }),
        oldSermonId: CURRENT_SERMON_ID,
      }),
    )
  })

  test('Off + next on last track → boundary notice, no switch', async () => {
    const { result } = await renderHookWithProviders(
      () => usePlayerToggleTrack({ ...defaultProps, index: 2 }), // last track
      { ctx },
    )

    await act(async () => {
      await result.current('next')
    })

    expect(ctx.get(trackToggleNoticeAtom)).toEqual({
      at: expect.any(Number),
      boundary: 'last',
      kind: 'boundary',
    })
    expect(mockReplaceAudio).not.toHaveBeenCalled()
    expect(mockSavePlaybackProgress).not.toHaveBeenCalled()
  })

  test('Off + prev on first track → boundary notice, no switch', async () => {
    const { result } = await renderHookWithProviders(
      () => usePlayerToggleTrack({ ...defaultProps, index: 0 }), // first track
      { ctx },
    )

    await act(async () => {
      await result.current('prev')
    })

    expect(ctx.get(trackToggleNoticeAtom)).toEqual({
      at: expect.any(Number),
      boundary: 'first',
      kind: 'boundary',
    })
    expect(mockReplaceAudio).not.toHaveBeenCalled()
    expect(mockSavePlaybackProgress).not.toHaveBeenCalled()
  })

  test('Queue + next on last track → setCurrentAudio called with first sermon', async () => {
    const { result } = await renderHookWithProviders(
      () => usePlayerToggleTrack({ ...defaultProps, index: 2 }), // last track
      { ctx },
    )
    await setAtomState({ repeatMode: RepeatMode.Queue })

    await act(async () => {
      await result.current('next')
    })

    expect(mockSetCurrentAudio).toHaveBeenCalledWith(
      expect.objectContaining({
        artwork: mockPlaylist.artwork,
        audioUrl: PREV_AUDIO_URL,
        id: PREV_SERMON_ID,
        title: 'Prev Sermon',
      }),
    )
    expect(mockReplaceAudio).toHaveBeenCalledWith(PREV_AUDIO_URL, 0)
    expect(ctx.get(trackToggleNoticeAtom)).toEqual({
      at: expect.any(Number),
      kind: 'wrap',
      to: 'first',
    })
  })

  test('Queue + prev on first track → setCurrentAudio called with last sermon', async () => {
    const { result } = await renderHookWithProviders(
      () => usePlayerToggleTrack({ ...defaultProps, index: 0 }), // first track
      { ctx },
    )
    await setAtomState({ repeatMode: RepeatMode.Queue })

    await act(async () => {
      await result.current('prev')
    })

    expect(mockSetCurrentAudio).toHaveBeenCalledWith(
      expect.objectContaining({
        artwork: mockPlaylist.artwork,
        audioUrl: NEXT_AUDIO_URL,
        id: NEXT_SERMON_ID,
        title: NEXT_SERMON_TITLE,
      }),
    )
    expect(mockReplaceAudio).toHaveBeenCalledWith(NEXT_AUDIO_URL, 0)
    expect(ctx.get(trackToggleNoticeAtom)).toEqual({
      at: expect.any(Number),
      kind: 'wrap',
      to: 'last',
    })
  })

  test('Queue + next in the middle → switch, no notice dispatched', async () => {
    const { result } = await renderHookWithProviders(
      () => usePlayerToggleTrack(defaultProps), // index 1 (middle)
      { ctx },
    )
    await setAtomState({ repeatMode: RepeatMode.Queue })

    await act(async () => {
      await result.current('next')
    })

    expect(mockSetCurrentAudio).toHaveBeenCalledWith(
      expect.objectContaining({ id: NEXT_SERMON_ID }),
    )
    expect(ctx.get(trackToggleNoticeAtom)).toBeNull()
  })

  test('Track + next on last track → restart current track', async () => {
    const { result } = await renderHookWithProviders(
      () => usePlayerToggleTrack({ ...defaultProps, index: 2 }), // last track
      { ctx },
    )
    await setAtomState({ repeatMode: RepeatMode.Track })

    await act(async () => {
      await result.current('next')
    })

    expect(mockSeekTo).toHaveBeenCalledWith(0)
    expect(mockPlay).toHaveBeenCalledTimes(1)
    expect(mockSetCurrentAudio).not.toHaveBeenCalled()
    expect(mockReplaceAudio).not.toHaveBeenCalled()
    expect(mockRecordSermonSwitch).not.toHaveBeenCalled()
    expect(ctx.get(trackToggleNoticeAtom)).toEqual({
      at: expect.any(Number),
      kind: 'restart',
    })
  })

  test('Track + prev on first track → restart current track', async () => {
    const { result } = await renderHookWithProviders(
      () => usePlayerToggleTrack({ ...defaultProps, index: 0 }), // first track
      { ctx },
    )
    await setAtomState({ repeatMode: RepeatMode.Track })

    await act(async () => {
      await result.current('prev')
    })

    expect(mockSeekTo).toHaveBeenCalledWith(0)
    expect(mockPlay).toHaveBeenCalledTimes(1)
    expect(mockSetCurrentAudio).not.toHaveBeenCalled()
    expect(mockReplaceAudio).not.toHaveBeenCalled()
    expect(mockRecordSermonSwitch).not.toHaveBeenCalled()
  })

  test('Track + next in the middle → restart current track, no switch', async () => {
    const { result } = await renderHookWithProviders(
      () => usePlayerToggleTrack(defaultProps), // index 1
      { ctx },
    )
    await setAtomState({ repeatMode: RepeatMode.Track })

    await act(async () => {
      await result.current('next')
    })

    expect(mockSeekTo).toHaveBeenCalledWith(0)
    expect(mockPlay).toHaveBeenCalledTimes(1)
    expect(mockSetCurrentAudio).not.toHaveBeenCalled()
    expect(mockReplaceAudio).not.toHaveBeenCalled()
    expect(mockRecordSermonSwitch).not.toHaveBeenCalled()
  })

  test('Track restart → seekTo rejection is caught and reported, no unhandled rejection', async () => {
    mockConsole('error')
    const seekError = new Error('seek failed')
    mockSeekTo.mockRejectedValue(seekError)

    const { result } = await renderHookWithProviders(
      () => usePlayerToggleTrack({ ...defaultProps, index: 2 }), // last track
      { ctx },
    )
    await setAtomState({ repeatMode: RepeatMode.Track })

    await act(async () => {
      await result.current('next')
    })

    expect(mockReportError).toHaveBeenCalledTimes(1)
    expect(mockReportError).toHaveBeenCalledWith(seekError, 'Ошибка при переключении трека')
  })

  test('Off + prev on first track → boundary notice, setCurrentAudio NOT called', async () => {
    const { result } = await renderHookWithProviders(
      () => usePlayerToggleTrack({ ...defaultProps, index: 0 }), // first track
      { ctx },
    )
    await setAtomState({ repeatMode: RepeatMode.Off })

    await act(async () => {
      await result.current('prev')
    })

    expect(ctx.get(trackToggleNoticeAtom)).toEqual({
      at: expect.any(Number),
      boundary: 'first',
      kind: 'boundary',
    })
    expect(mockSetCurrentAudio).not.toHaveBeenCalled()
    expect(mockReplaceAudio).not.toHaveBeenCalled()
  })

  test('no playlist → no-op', async () => {
    const { result } = await renderHookWithProviders(
      () => usePlayerToggleTrack({ ...defaultProps, currentPlaylist: null }),
      { ctx },
    )

    await act(async () => {
      await result.current('next')
    })

    expect(mockReplaceAudio).not.toHaveBeenCalled()
    expect(mockSavePlaybackProgress).not.toHaveBeenCalled()
  })

  test('offline + uncached next → guard blocks, no switch', async () => {
    mockGuardOfflinePlayback.mockResolvedValue(true)

    const { result } = await renderHookWithProviders(() => usePlayerToggleTrack(defaultProps), {
      ctx,
    })
    await setAtomState({ currentAudio: { id: CURRENT_SERMON_ID }, isOnline: false })

    await act(async () => {
      await result.current('next')
    })

    expect(mockGuardOfflinePlayback).toHaveBeenCalledWith(NEXT_AUDIO_URL, false)
    expect(mockReplaceAudio).not.toHaveBeenCalled()
    expect(mockSetCurrentAudio).not.toHaveBeenCalled()
    expect(mockSavePlaybackProgress).not.toHaveBeenCalled()
    expect(ctx.get(trackToggleNoticeAtom)).toBeNull()
  })

  test('offline + cached next → switch proceeds', async () => {
    const { result } = await renderHookWithProviders(() => usePlayerToggleTrack(defaultProps), {
      ctx,
    })
    await setAtomState({ currentAudio: { id: CURRENT_SERMON_ID }, isOnline: false })

    await act(async () => {
      await result.current('next')
    })

    expect(mockGuardOfflinePlayback).toHaveBeenCalledWith(NEXT_AUDIO_URL, false)
    expect(mockReplaceAudio).toHaveBeenCalledWith(NEXT_AUDIO_URL, 0)
  })

  test('online next → guard called with true, switch proceeds', async () => {
    const { result } = await renderHookWithProviders(() => usePlayerToggleTrack(defaultProps), {
      ctx,
    })
    await setAtomState({ currentAudio: { id: CURRENT_SERMON_ID }, isOnline: true })

    await act(async () => {
      await result.current('next')
    })

    expect(mockGuardOfflinePlayback).toHaveBeenCalledWith(NEXT_AUDIO_URL, true)
    expect(mockReplaceAudio).toHaveBeenCalledWith(NEXT_AUDIO_URL, 0)
  })

  test('Queue + offline + uncached wrap → guard blocks, no wrap notice', async () => {
    mockGuardOfflinePlayback.mockResolvedValue(true)

    const { result } = await renderHookWithProviders(
      () => usePlayerToggleTrack({ ...defaultProps, index: 2 }), // last track
      { ctx },
    )
    await setAtomState({ isOnline: false, repeatMode: RepeatMode.Queue })

    await act(async () => {
      await result.current('next')
    })

    expect(mockGuardOfflinePlayback).toHaveBeenCalledWith(PREV_AUDIO_URL, false)
    expect(mockSetCurrentAudio).not.toHaveBeenCalled()
    expect(mockReplaceAudio).not.toHaveBeenCalled()
    expect(ctx.get(trackToggleNoticeAtom)).toBeNull()
  })

  test('Queue + prev on first track with no-audioUrl wrap target → no wrap notice, no switch', async () => {
    const noUrlPlaylist: PlaylistData = {
      ...mockPlaylist,
      sermons: mockPlaylist.sermons.map((sermon, index) =>
        index === 2 ? { ...sermon, audioUrl: undefined } : sermon,
      ),
    }

    const { result } = await renderHookWithProviders(
      () =>
        usePlayerToggleTrack({
          ...defaultProps,
          currentPlaylist: noUrlPlaylist,
          index: 0, // first track
        }),
      { ctx },
    )
    await setAtomState({ repeatMode: RepeatMode.Queue })

    await act(async () => {
      await result.current('prev')
    })

    expect(mockGuardOfflinePlayback).not.toHaveBeenCalled()
    expect(ctx.get(trackToggleNoticeAtom)).toBeNull()
    expect(mockSetCurrentAudio).not.toHaveBeenCalled()
    expect(mockReplaceAudio).not.toHaveBeenCalled()
    expect(mockSavePlaybackProgress).not.toHaveBeenCalled()
  })
})
