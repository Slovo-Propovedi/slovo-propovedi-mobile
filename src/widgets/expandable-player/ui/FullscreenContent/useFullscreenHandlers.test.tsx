import { act } from '@testing-library/react-native'
import {
  cacheQueueAtom,
  cacheUpdateTriggerAtom,
  cancelCacheDownload,
  enqueueCache,
} from 'entities/offline-cache'
import { currentAudioAtom, positionAtom } from 'entities/player'
import { ctx } from 'shared/lib/reatom-ctx'
import { renderHookWithProviders } from 'shared/mocks/renderWithProviders'
import { isOnlineAtom } from 'shared/model'
import { queuePagerPageAtom, queuePagerProgressSv } from '../../model/queuePagerState'
import { showDetailsAtom } from '../../model/showDetailsAtom'
import { showPlaylistAtom } from '../../model/showPlaylistAtom'
import { useFullscreenHandlers } from './useFullscreenHandlers'

const AUDIO_CACHE_MODULE = 'entities/offline-cache'

jest.mock('entities/offline-cache', () => {
  const actual = jest.requireActual('entities/offline-cache')
  return {
    ...actual,
    cancelCacheDownload: jest.fn(),
    enqueueCache: jest.fn().mockResolvedValue('file:///cached.mp3'),
    removeFromCache: jest.fn(),
    useIsCached: jest.fn(),
  }
})

jest.mock('../../model/showDetailsAtom', () => {
  const { atom } = jest.requireActual('@reatom/framework')
  return { showDetailsAtom: atom(false, 'mockShowDetailsAtom') }
})

jest.mock('../../model/showMenuAtom', () => {
  const { atom } = jest.requireActual('@reatom/framework')
  return { showMenuAtom: atom(false, 'mockShowMenuAtom') }
})

jest.mock('../../model/showPlaylistAtom', () => {
  const { atom } = jest.requireActual('@reatom/framework')
  return { showPlaylistAtom: atom(false, 'mockShowPlaylistAtom') }
})

jest.mock('@gorhom/bottom-sheet', () => ({}))

const AUDIO_URL = 'https://example.com/audio.mp3'
const SERMON_ID = 'sermon-1'

const mockAudio = {
  artist: 'Author',
  artwork: null,
  audioUrl: AUDIO_URL,
  id: SERMON_ID,
  title: 'Test Sermon',
}

const mockSeekTo = jest.fn().mockResolvedValue(undefined)
const mockTogglePlay = jest.fn().mockResolvedValue(undefined)

const mockedEnqueueCache = jest.mocked(enqueueCache)
const mockedCancelCacheDownload = jest.mocked(cancelCacheDownload)
const mockedRemoveFromCache = jest.requireMock(AUDIO_CACHE_MODULE).removeFromCache as jest.Mock
const mockedUseIsCached = jest.requireMock(AUDIO_CACHE_MODULE).useIsCached as jest.Mock

jest.mock('entities/player', () => {
  const { atom } = jest.requireActual('@reatom/framework')
  return {
    currentAudioAtom: atom(null, 'mockCurrentAudioAtom'),
    currentPlaylistAtom: atom(null, 'mockCurrentPlaylistAtom'),
    downloadingAudioUrlAtom: atom(null, 'mockDownloadingAudioUrlAtom'),
    durationAtom: atom(0, 'mockDurationAtom'),
    isDownloadingAtom: atom(false, 'mockIsDownloadingAtom'),
    positionAtom: atom(0, 'mockPositionAtom'),
    useGuardedTogglePlay: () => ({ togglePlay: mockTogglePlay }),
    usePlayer: () => ({ seekTo: mockSeekTo }),
    useSeekControls: () => ({
      startSeek: jest.fn(),
      stopSeek: jest.fn(),
    }),
  }
})

const renderHandlers = () => renderHookWithProviders(() => useFullscreenHandlers(true), { ctx })

describe('useFullscreenHandlers handleOpenPlaylist', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    showDetailsAtom(ctx, false)
    showPlaylistAtom(ctx, false)
  })

  test('closes the details overlay when the playlist opens', async () => {
    const { result } = await renderHandlers()

    await act(async () => {
      result.current.setShowDetails(true)
    })
    expect(ctx.get(showDetailsAtom)).toBe(true)

    await act(async () => {
      result.current.handleOpenPlaylist()
    })

    expect(ctx.get(showDetailsAtom)).toBe(false)
    expect(ctx.get(showPlaylistAtom)).toBe(true)
  })

  test('collapses the open queue when the details overlay opens', async () => {
    showPlaylistAtom(ctx, true)
    const { result } = await renderHandlers()

    await act(async () => {
      result.current.setShowDetails(true)
    })

    expect(ctx.get(showDetailsAtom)).toBe(true)
    expect(ctx.get(showPlaylistAtom)).toBe(false)
  })

  test('pins the pager to the queue when the details overlay collapses the open queue', async () => {
    showPlaylistAtom(ctx, true)
    queuePagerPageAtom(ctx, 'history')
    queuePagerProgressSv.value = 1
    const { result } = await renderHandlers()

    await act(async () => {
      result.current.setShowDetails(true)
    })

    expect(ctx.get(queuePagerPageAtom)).toBe('queue')
    expect(queuePagerProgressSv.value).toBe(0)
    queuePagerProgressSv.value = 0
  })

  test('keeps the queue hidden when the details overlay closes', async () => {
    showPlaylistAtom(ctx, true)
    const { result } = await renderHandlers()

    await act(async () => {
      result.current.setShowDetails(true)
    })
    await act(async () => {
      result.current.setShowDetails(false)
    })

    expect(ctx.get(showDetailsAtom)).toBe(false)
    expect(ctx.get(showPlaylistAtom)).toBe(false)
  })
})

describe('useFullscreenHandlers handleTogglePlay', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockTogglePlay.mockResolvedValue(undefined)
    currentAudioAtom(ctx, null)
  })

  test('delegates to useGuardedTogglePlay', async () => {
    currentAudioAtom(ctx, mockAudio)

    const { result } = await renderHandlers()

    await act(async () => {
      await result.current.handleTogglePlay()
    })

    expect(mockTogglePlay).toHaveBeenCalledTimes(1)
  })

  test('handleTogglePlay is the hook togglePlay reference', async () => {
    const { result } = await renderHandlers()

    expect(result.current.handleTogglePlay).toBe(mockTogglePlay)
  })
})

describe('useFullscreenHandlers handleToggleCache', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockedUseIsCached.mockReturnValue(false)
    mockedEnqueueCache.mockResolvedValue('file:///cached.mp3')
    mockedRemoveFromCache.mockResolvedValue(true)
    currentAudioAtom(ctx, null)
    isOnlineAtom(ctx, true)
    cacheQueueAtom(ctx, {})
    const { downloadingAudioUrlAtom, isDownloadingAtom } = jest.requireMock('entities/player')
    isDownloadingAtom(ctx, false)
    downloadingAudioUrlAtom(ctx, null)
  })

  test('enqueues via enqueueCache with manual source and increments the cache trigger', async () => {
    currentAudioAtom(ctx, mockAudio)

    const { result } = await renderHandlers()
    const initialTrigger = ctx.get(cacheUpdateTriggerAtom)

    await act(async () => {
      await result.current.handleToggleCache()
    })

    expect(mockedUseIsCached).toHaveBeenCalledWith(AUDIO_URL, initialTrigger)
    expect(mockedEnqueueCache).toHaveBeenCalledWith(ctx, AUDIO_URL, 'manual')
    expect(mockedRemoveFromCache).not.toHaveBeenCalled()
    expect(ctx.get(cacheUpdateTriggerAtom)).toBe(initialTrigger + 1)
  })

  test('removes from cache and increments the trigger when already cached', async () => {
    mockedUseIsCached.mockReturnValue(true)
    currentAudioAtom(ctx, mockAudio)

    const { result } = await renderHandlers()
    const initialTrigger = ctx.get(cacheUpdateTriggerAtom)

    await act(async () => {
      await result.current.handleToggleCache()
    })

    expect(mockedRemoveFromCache).toHaveBeenCalledWith(AUDIO_URL)
    expect(mockedEnqueueCache).not.toHaveBeenCalled()
    expect(ctx.get(cacheUpdateTriggerAtom)).toBe(initialTrigger + 1)
  })

  test('does not enqueue when offline and not cached', async () => {
    currentAudioAtom(ctx, mockAudio)

    const { result } = await renderHandlers()
    const initialTrigger = ctx.get(cacheUpdateTriggerAtom)

    await act(async () => {
      isOnlineAtom(ctx, false)
    })

    await act(async () => {
      await result.current.handleToggleCache()
    })

    expect(mockedEnqueueCache).not.toHaveBeenCalled()
    expect(mockedRemoveFromCache).not.toHaveBeenCalled()
    expect(ctx.get(cacheUpdateTriggerAtom)).toBe(initialTrigger)
  })

  test('removes from cache when offline and cached', async () => {
    mockedUseIsCached.mockReturnValue(true)
    currentAudioAtom(ctx, mockAudio)

    const { result } = await renderHandlers()
    const initialTrigger = ctx.get(cacheUpdateTriggerAtom)

    await act(async () => {
      isOnlineAtom(ctx, false)
    })

    await act(async () => {
      await result.current.handleToggleCache()
    })

    expect(mockedRemoveFromCache).toHaveBeenCalledWith(AUDIO_URL)
    expect(mockedEnqueueCache).not.toHaveBeenCalled()
    expect(ctx.get(cacheUpdateTriggerAtom)).toBe(initialTrigger + 1)
  })

  test('cancels the download when the current audio is downloading', async () => {
    currentAudioAtom(ctx, mockAudio)
    const { downloadingAudioUrlAtom, isDownloadingAtom } = jest.requireMock('entities/player')

    const { result } = await renderHandlers()

    await act(async () => {
      isDownloadingAtom(ctx, true)
      downloadingAudioUrlAtom(ctx, AUDIO_URL)
    })

    await act(async () => {
      await result.current.handleToggleCache()
    })

    expect(mockedCancelCacheDownload).toHaveBeenCalledWith(ctx, AUDIO_URL)
    expect(mockedEnqueueCache).not.toHaveBeenCalled()
    expect(mockedRemoveFromCache).not.toHaveBeenCalled()
  })

  test('cancels the queue entry when the current audio is queued', async () => {
    currentAudioAtom(ctx, mockAudio)

    const { result } = await renderHandlers()

    await act(async () => {
      cacheQueueAtom(ctx, { [AUDIO_URL]: { enqueuedAt: 0, source: 'manual' } })
    })

    await act(async () => {
      await result.current.handleToggleCache()
    })

    expect(mockedCancelCacheDownload).toHaveBeenCalledWith(ctx, AUDIO_URL)
    expect(mockedEnqueueCache).not.toHaveBeenCalled()
    expect(mockedRemoveFromCache).not.toHaveBeenCalled()
  })

  test('exposes isQueued and visualState from the resolver', async () => {
    currentAudioAtom(ctx, mockAudio)

    const { result } = await renderHandlers()

    expect(result.current.isQueued).toBe(false)
    expect(result.current.visualState).toBe('cloud')

    await act(async () => {
      cacheQueueAtom(ctx, { [AUDIO_URL]: { enqueuedAt: 0, source: 'manual' } })
    })

    expect(result.current.isQueued).toBe(true)
    expect(result.current.visualState).toBe('queued')
  })
})

describe('useFullscreenHandlers position subscription gate', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    positionAtom(ctx, 0)
  })

  test('collapsed handlers do not re-render on position ticks', async () => {
    let renderCount = 0
    await renderHookWithProviders(
      ({ isExpanded }: { isExpanded: boolean }) => {
        renderCount += 1
        return useFullscreenHandlers(isExpanded)
      },
      { ctx, initialProps: { isExpanded: false } },
    )
    const baseline = renderCount

    await act(async () => {
      positionAtom(ctx, 42000)
    })

    expect(renderCount).toBe(baseline)
  })

  test('the expand render reads the fresh position immediately', async () => {
    const { rerender, result } = await renderHookWithProviders(
      ({ isExpanded }: { isExpanded: boolean }) => useFullscreenHandlers(isExpanded),
      { ctx, initialProps: { isExpanded: false } },
    )

    await act(async () => {
      positionAtom(ctx, 42000)
    })
    await rerender({ isExpanded: true })

    expect(result.current.position).toBe(42000)
  })

  test('expanded handlers re-render on position ticks', async () => {
    const { result } = await renderHookWithProviders(
      ({ isExpanded }: { isExpanded: boolean }) => useFullscreenHandlers(isExpanded),
      { ctx, initialProps: { isExpanded: true } },
    )

    await act(async () => {
      positionAtom(ctx, 5000)
    })

    expect(result.current.position).toBe(5000)
  })
})
