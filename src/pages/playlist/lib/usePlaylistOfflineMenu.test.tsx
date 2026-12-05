import { createCtx } from '@reatom/framework'
import { act } from '@testing-library/react-native'
import {
  activeCacheUrlAtom,
  audioCacheService,
  cachedUrlsAtom,
  cacheQueueAtom,
  type CacheQueueEntry,
  cacheUpdateTriggerAtom,
  hasInflightCacheDownloads,
  markUrlCached,
} from 'entities/offline-cache'
import { renderHookWithProviders } from 'shared/mocks/renderWithProviders'
import { isOnlineAtom } from 'shared/model'
import { isCachingPlaylistAtom } from '../model'
import { playlistOfflineService } from './PlaylistOfflineService'
import { usePlaylistCacheStatus } from './usePlaylistCacheStatus'
import { usePlaylistOfflineMenu } from './usePlaylistOfflineMenu'

const FIRST_AUDIO_URL = 'http://example.com/1.mp3'

jest.mock('entities/offline-cache', () => {
  const actual = jest.requireActual('entities/offline-cache')
  return {
    ...actual,
    audioCacheService: {
      ...actual.audioCacheService,
      clearCache: jest.fn().mockResolvedValue(undefined),
      isCached: jest.fn().mockResolvedValue(false),
    },
    hasInflightCacheDownloads: jest.fn(),
  }
})

const mockedIsCached = jest.mocked(audioCacheService.isCached)
const mockedClearCache = jest.mocked(audioCacheService.clearCache)
const mockedHasInflightCacheDownloads = jest.mocked(hasInflightCacheDownloads)

const TRACKS = [
  { audioUrl: FIRST_AUDIO_URL, id: '1', title: 'Первая' },
  { audioUrl: 'http://example.com/2.mp3', id: '2', title: 'Вторая' },
]

const renderMenu = async () => {
  const ctx = createCtx()
  isOnlineAtom(ctx, true)
  isCachingPlaylistAtom(ctx, false)
  cacheQueueAtom(ctx, {})

  const { result } = await renderHookWithProviders(
    () => usePlaylistOfflineMenu(TRACKS, 'Плейлист', usePlaylistCacheStatus(TRACKS)),
    {
      ctx,
    },
  )

  return { ctx, result }
}

const renderMenuWithQueue = async (queue: Record<string, CacheQueueEntry>) => {
  const ctx = createCtx()
  isOnlineAtom(ctx, true)
  isCachingPlaylistAtom(ctx, false)
  cacheQueueAtom(ctx, queue)

  const { result } = await renderHookWithProviders(
    () => usePlaylistOfflineMenu(TRACKS, 'Плейлист', usePlaylistCacheStatus(TRACKS)),
    {
      ctx,
    },
  )

  return { ctx, result }
}

const settleCacheStatus = async () => {
  await act(async () => {
    await Promise.resolve()
  })
}

describe('usePlaylistOfflineMenu', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockedIsCached.mockResolvedValue(false)
    mockedHasInflightCacheDownloads.mockReturnValue(false)
  })

  describe('isClearCacheDisabled', () => {
    test('is true when cachedCount===0', async () => {
      mockedIsCached.mockResolvedValue(false)

      const { result } = await renderMenu()
      await settleCacheStatus()

      expect(result.current.isClearCacheDisabled).toBe(true)
    })

    test('is false when cachedCount>0 and queue empty and no active download', async () => {
      mockedIsCached.mockResolvedValue(true)

      const { result } = await renderMenu()
      await settleCacheStatus()

      expect(result.current.isClearCacheDisabled).toBe(false)
    })

    test('is true when the queue is non-empty', async () => {
      const { result } = await renderMenuWithQueue({
        [FIRST_AUDIO_URL]: { enqueuedAt: 0, source: 'playlist' },
      })
      await settleCacheStatus()

      expect(result.current.isClearCacheDisabled).toBe(true)
    })

    test('is true when a download is active', async () => {
      const { ctx, result } = await renderMenu()
      await settleCacheStatus()

      await act(() => {
        activeCacheUrlAtom(ctx, FIRST_AUDIO_URL)
      })

      expect(result.current.isClearCacheDisabled).toBe(true)
    })

    test('reacts to activeCacheUrlAtom changes', async () => {
      mockedIsCached.mockResolvedValue(true)
      const { ctx, result } = await renderMenu()
      await settleCacheStatus()

      expect(result.current.isClearCacheDisabled).toBe(false)

      await act(() => {
        activeCacheUrlAtom(ctx, FIRST_AUDIO_URL)
      })

      expect(result.current.isClearCacheDisabled).toBe(true)

      await act(() => {
        activeCacheUrlAtom(ctx, null)
      })

      expect(result.current.isClearCacheDisabled).toBe(false)
    })
  })

  describe('isAddAllToOfflineDisabled', () => {
    test('is true when all tracks are cached', async () => {
      mockedIsCached.mockResolvedValue(true)

      const { result } = await renderMenu()
      await settleCacheStatus()

      expect(result.current.isAddAllToOfflineDisabled).toBe(true)
      expect(result.current.allCached).toBe(true)
    })

    test('is true when offline', async () => {
      const ctx = createCtx()
      isOnlineAtom(ctx, false)
      isCachingPlaylistAtom(ctx, false)
      cacheQueueAtom(ctx, {})

      const { result } = await renderHookWithProviders(
        () => usePlaylistOfflineMenu(TRACKS, 'Плейлист', usePlaylistCacheStatus(TRACKS)),
        { ctx },
      )
      await settleCacheStatus()

      expect(result.current.isAddAllToOfflineDisabled).toBe(true)
    })

    test('is false when not all cached and online', async () => {
      mockedIsCached.mockResolvedValue(false)

      const { result } = await renderMenu()
      await settleCacheStatus()

      expect(result.current.isAddAllToOfflineDisabled).toBe(false)
    })

    test('is true when the playlist has no tracks', async () => {
      const ctx = createCtx()
      isOnlineAtom(ctx, true)
      isCachingPlaylistAtom(ctx, false)
      cacheQueueAtom(ctx, {})

      const { result } = await renderHookWithProviders(
        () => usePlaylistOfflineMenu([], 'Пустой плейлист', usePlaylistCacheStatus([])),
        { ctx },
      )
      await settleCacheStatus()

      expect(result.current.isAddAllToOfflineDisabled).toBe(true)
    })
  })

  describe('handlers', () => {
    afterEach(() => {
      jest.restoreAllMocks()
    })

    test('handleStopCaching delegates to playlistOfflineService.cancelPlaylistOfflineAdd', async () => {
      const cancelSpy = jest.spyOn(playlistOfflineService, 'cancelPlaylistOfflineAdd')
      const { ctx, result } = await renderMenu()

      await act(() => {
        result.current.handleStopCaching()
      })

      expect(cancelSpy).toHaveBeenCalledWith(ctx)
    })

    test('handleClearCacheConfirm clears the cache and bumps the trigger', async () => {
      const { ctx, result } = await renderMenu()
      await settleCacheStatus()
      await act(() => {
        markUrlCached(ctx, FIRST_AUDIO_URL)
      })
      const before = ctx.get(cacheUpdateTriggerAtom)

      await act(async () => {
        await result.current.handleClearCacheConfirm()
      })

      expect(mockedClearCache).toHaveBeenCalled()
      expect(ctx.get(cachedUrlsAtom)).toEqual({})
      expect(ctx.get(cacheUpdateTriggerAtom)).toBe(before + 1)
    })

    test('handleClearCacheOption opens the dialog when no download is active', async () => {
      const { result } = await renderMenu()
      await settleCacheStatus()

      await act(() => {
        result.current.handleClearCacheOption()
      })

      expect(result.current.clearDialogVisible).toBe(true)
    })

    test('handleClearCacheOption does not open the dialog when a download is active', async () => {
      const { result } = await renderMenu()
      await settleCacheStatus()
      mockedHasInflightCacheDownloads.mockReturnValue(true)

      await act(() => {
        result.current.handleClearCacheOption()
      })

      expect(result.current.clearDialogVisible).toBe(false)
    })

    test('handleClearCacheConfirm skips clearCache when a download is active', async () => {
      const { result } = await renderMenu()
      await settleCacheStatus()
      mockedHasInflightCacheDownloads.mockReturnValue(true)

      await act(async () => {
        await result.current.handleClearCacheConfirm()
      })

      expect(mockedClearCache).not.toHaveBeenCalled()
    })

    test('handleAddAllToOfflineOption opens the add-to-offline dialog', async () => {
      const { result } = await renderMenu()
      await settleCacheStatus()

      await act(() => {
        result.current.handleAddAllToOfflineOption()
      })

      expect(result.current.cacheDialogVisible).toBe(true)
    })

    test('handleAddAllToOfflineConfirm starts adding the playlist to offline', async () => {
      const addPlaylistToOfflineSpy = jest
        .spyOn(playlistOfflineService, 'addPlaylistToOffline')
        .mockResolvedValue(undefined)
      const { ctx, result } = await renderMenu()
      await settleCacheStatus()

      await act(async () => {
        await result.current.handleAddAllToOfflineConfirm()
      })

      expect(addPlaylistToOfflineSpy).toHaveBeenCalledWith(ctx, TRACKS, 'Плейлист')
    })
  })
})
