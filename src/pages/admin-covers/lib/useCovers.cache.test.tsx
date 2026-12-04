import AsyncStorage from '@react-native-async-storage/async-storage'
import { act, waitFor } from '@testing-library/react-native'
import { coversMocks } from 'shared/api/generated'
import { mockConsole, renderHookWithProviders } from 'shared/mocks'
import { coversPageCache, coversPageCacheKey } from './coversPageCache'
import { useCovers } from './useCovers'

const mockFetchPage = jest.fn()

jest.mock('shared/api', () => ({
  fetchCoversPage: (...args: unknown[]) => mockFetchPage(...args),
}))

jest.mock('shared/model/error-dialog', () => ({ reportError: jest.fn() }))

jest.mock('expo-router', () => ({
  useFocusEffect: (callback: () => (() => void) | void) => {
    const { useEffect } = jest.requireActual('react') as {
      useEffect: (effect: () => (() => void) | void, deps: unknown[]) => void
    }

    useEffect(callback, [callback])
  },
}))

const CACHE_RECORD_KEY = 'sessionCache:adminCoversPage'
const CACHED_FIRST = 'cached-first'
const SECOND = 'second'
const VALID_COLOR = '#123456'
const DEFAULT_KEY = coversPageCacheKey('', 'uploadedAt', 'desc')

// Zod-valid ids and colours: the session cache re-parses every page at the
// read boundary, so faker's literal `^#RRGGBB$` colours and free-form ids
// would be rejected.
const COVER_IDS: Record<string, string> = {
  cached: '11111111-1111-4111-8111-111111111111',
  [CACHED_FIRST]: '66666666-6666-4666-8666-666666666666',
  default: '33333333-3333-4333-8333-333333333333',
  fresh: '22222222-2222-4222-8222-222222222222',
  'fresh-searched': '55555555-5555-4555-8555-555555555555',
  searched: '44444444-4444-4444-8444-444444444444',
  [SECOND]: '77777777-7777-4777-8777-777777777777',
}

const buildCover = (name: string) =>
  coversMocks.getCoversControllerCreateResponseMock({
    bottomColor: VALID_COLOR,
    id: COVER_IDS[name],
    label: null,
    primaryColor: null,
  })

const coverNames = (covers: Array<{ id: string }>) =>
  covers.map(cover => Object.keys(COVER_IDS).find(name => COVER_IDS[name] === cover.id))

const makePage = (items: ReturnType<typeof buildCover>[], total = items.length) =>
  coversMocks.getCoversControllerFindAllResponseMock({ items, limit: 30, offset: 0, total })

const seedCache = (key: string, page: ReturnType<typeof makePage>) =>
  AsyncStorage.setItem(CACHE_RECORD_KEY, JSON.stringify({ entries: [{ key, value: page }] }))

// The cache writes are a serialized promise chain; a macrotask turn drains it.
const flushWrites = () => new Promise<void>(resolve => setTimeout(resolve, 0))

const deferred = <T,>() => {
  let resolve!: (value: T) => void
  const promise = new Promise<T>(resolvePromise => {
    resolve = resolvePromise
  })

  return { promise, resolve }
}

describe('useCovers cache', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  test('renders the cached page instantly and swaps in the revalidated one', async () => {
    await seedCache(DEFAULT_KEY, makePage([buildCover('cached')], 1))
    const revalidate = deferred<ReturnType<typeof makePage>>()
    mockFetchPage.mockReturnValueOnce(revalidate.promise)

    const { result } = await renderHookWithProviders(() => useCovers())

    await waitFor(() => expect(coverNames(result.current.covers)).toEqual(['cached']))
    expect(result.current.isLoading).toBe(false)

    await act(async () => {
      revalidate.resolve(makePage([buildCover('fresh')], 1))
    })

    await waitFor(() => expect(coverNames(result.current.covers)).toEqual(['fresh']))
  })

  test('keeps the cached page when the background revalidation fails', async () => {
    mockConsole('error')
    const cached = makePage([buildCover('cached')], 1)
    await seedCache(DEFAULT_KEY, cached)
    mockFetchPage.mockRejectedValue(new Error('network down'))

    const { result } = await renderHookWithProviders(() => useCovers())

    await waitFor(() => expect(coverNames(result.current.covers)).toEqual(['cached']))
    await act(async () => {})

    expect(coverNames(result.current.covers)).toEqual(['cached'])
    expect(result.current.isError).toBe(false)
    await expect(coversPageCache.read(DEFAULT_KEY)).resolves.toEqual(cached)
  })

  test('rejects cached data that does not match the page schema', async () => {
    await AsyncStorage.setItem(
      CACHE_RECORD_KEY,
      JSON.stringify({ entries: [{ key: DEFAULT_KEY, value: { items: 'broken' } }] }),
    )
    mockFetchPage.mockResolvedValueOnce(makePage([buildCover('fresh')], 1))

    await expect(coversPageCache.read(DEFAULT_KEY)).resolves.toBeUndefined()

    const { result } = await renderHookWithProviders(() => useCovers())

    await waitFor(() => expect(coverNames(result.current.covers)).toEqual(['fresh']))
  })

  test('keys the cache by query and sort combination', async () => {
    await seedCache(
      coversPageCacheKey('Пасха', 'name', 'asc'),
      makePage([buildCover('searched')], 1),
    )
    const sortedPage = deferred<ReturnType<typeof makePage>>()
    mockFetchPage
      .mockResolvedValueOnce(makePage([buildCover('default')], 1))
      .mockResolvedValueOnce(makePage([]))
      .mockReturnValueOnce(sortedPage.promise)

    const { result } = await renderHookWithProviders(() => useCovers())
    await waitFor(() => expect(coverNames(result.current.covers)).toEqual(['default']))

    await act(async () => {
      result.current.setSearch('Пасха')
    })
    await waitFor(
      () => expect(mockFetchPage).toHaveBeenCalledWith('Пасха', 0, 'uploadedAt', 'desc'),
      { timeout: 2000 },
    )

    await act(async () => {
      result.current.setSortBy('name')
    })
    await waitFor(() => expect(coverNames(result.current.covers)).toEqual(['searched']))
    expect(result.current.isLoading).toBe(false)

    await act(async () => {
      sortedPage.resolve(makePage([buildCover('fresh-searched')], 1))
    })

    await waitFor(() => expect(coverNames(result.current.covers)).toEqual(['fresh-searched']))
  })

  test('evicts the oldest query/sort pages beyond the bound', async () => {
    const uuidFor = (index: number) => `00000000-0000-4000-8000-${String(index).padStart(12, '0')}`

    for (let index = 0; index <= 50; index += 1) {
      const cover = coversMocks.getCoversControllerCreateResponseMock({
        bottomColor: VALID_COLOR,
        id: uuidFor(index),
        label: null,
        primaryColor: null,
      })
      await coversPageCache.fetchThrough(`q${index}|uploadedAt|desc`, async () =>
        makePage([cover], 1),
      )
    }
    await flushWrites()

    await expect(coversPageCache.read('q0|uploadedAt|desc')).resolves.toBeUndefined()
    await expect(coversPageCache.read('q50|uploadedAt|desc')).resolves.toBeDefined()
  })

  test('appends the next page on top of the cached first page', async () => {
    await seedCache(DEFAULT_KEY, makePage([buildCover(CACHED_FIRST)], 2))
    const revalidate = deferred<ReturnType<typeof makePage>>()
    mockFetchPage
      .mockReturnValueOnce(revalidate.promise)
      .mockResolvedValueOnce(makePage([buildCover(SECOND)], 2))

    const { result } = await renderHookWithProviders(() => useCovers())

    await waitFor(() => expect(coverNames(result.current.covers)).toEqual([CACHED_FIRST]))
    expect(result.current.isLoading).toBe(false)

    await act(async () => {
      await result.current.loadMore()
    })

    expect(mockFetchPage).toHaveBeenLastCalledWith('', 1, 'uploadedAt', 'desc')
    expect(coverNames(result.current.covers)).toEqual([CACHED_FIRST, SECOND])
    expect(result.current.hasMore).toBe(false)

    // The background revalidation lands after the append: the fresh first page
    // replaces the painted list (the appended page is not shadowed permanently —
    // it can be re-fetched), and the total decides `hasMore` again.
    await act(async () => {
      revalidate.resolve(makePage([buildCover('fresh')], 2))
    })

    await waitFor(() => expect(coverNames(result.current.covers)).toEqual(['fresh']))
    expect(result.current.hasMore).toBe(true)
  })
})
