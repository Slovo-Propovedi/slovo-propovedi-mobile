import { act } from '@testing-library/react-native'
import { type APITypes } from 'shared/api'
import { sermonsMocks } from 'shared/api/generated'
import { renderHookWithProviders } from 'shared/mocks'
import { usePreacherSermons } from './usePreacherSermons'

const PREACHER_NAME = 'Пётр Петров'
const SECOND_ARTIST_NAME = 'second-artist'

const mockFindAll = jest.fn()

jest.mock('shared/api', () => ({
  sermonsApi: { getSermons: () => ({ sermonControllerFindAll: mockFindAll }) },
}))

jest.mock('shared/model/error-dialog', () => ({ reportError: jest.fn() }))

// The hook renders the full entity graph; a cold Jest cache can exceed the
// default 15s per test.
jest.setTimeout(30_000)

const ARTIST = 'Иван Иванов'
const OTHER_ARTIST = PREACHER_NAME
const PAGE_SIZE = 20
const AUTO_CONTINUE_PAGE_LIMIT = 10

// The generated faker response builds the whole nested sermon/playlist graph on
// every call (several seconds each), so every fixture derives from one
// module-level template instead of regenerating it per page and sermon.
const PAGE_TEMPLATE = sermonsMocks.getSermonControllerFindAllResponseMock()
const SERMON_TEMPLATE = PAGE_TEMPLATE.sermons[0]

const buildSermon = (id: string, artist: string): APITypes.SermonEntity => ({
  ...SERMON_TEMPLATE,
  artist,
  id,
})

const buildPage = (
  sermons: APITypes.SermonEntity[],
  nextCursor: null | string,
): APITypes.AllSermonsResponse => ({ ...PAGE_TEMPLATE, nextCursor, sermons })

const deferred = <T,>() => {
  let resolve!: (value: T) => void
  const promise = new Promise<T>(res => {
    resolve = res
  })

  return { promise, resolve }
}

// Flushes the hook's sequential promise chain (up to 10 pages) and lets React
// commit each state update. Real microtask turns, no fake timers — avoids the
// fake-timer/act interleaving that flakes under full-suite load.
const flushAsync = async () => {
  for (let turn = 0; turn < 20; turn += 1)
    await act(async () => {
      await Promise.resolve()
    })
}

describe('usePreacherSermons', () => {
  beforeEach(() => {
    // reset (not clear): a timed-out test must not leak queued once-values
    // into the next test.
    jest.resetAllMocks()
  })

  test('is loading while the first page is in flight', async () => {
    const pending = deferred<APITypes.AllSermonsResponse>()
    mockFindAll.mockReturnValue(pending.promise)

    const { result } = await renderHookWithProviders(() => usePreacherSermons(ARTIST))

    expect(result.current.isLoading).toBe(true)

    await act(async () => {
      pending.resolve(buildPage([buildSermon('first', ARTIST)], null))
    })
    await flushAsync()

    expect(result.current.isLoading).toBe(false)
  })

  test('loads the first page and keeps only exact-artist sermons', async () => {
    const exactCaseInsensitive = buildSermon('exact-1', `  ${ARTIST.toLowerCase()} `)
    const exact = buildSermon('exact-2', ARTIST)
    const longerName = buildSermon('longer', `${ARTIST} младший`)
    mockFindAll.mockResolvedValue(buildPage([exactCaseInsensitive, longerName, exact], null))

    const { result } = await renderHookWithProviders(() => usePreacherSermons(ARTIST))
    await flushAsync()

    expect(result.current.isLoading).toBe(false)
    expect(result.current.items.map(sermon => sermon.id)).toEqual(['exact-1', 'exact-2'])
    expect(result.current.hasMore).toBe(false)
    expect(mockFindAll).toHaveBeenCalledWith({ search: ARTIST, take: PAGE_SIZE })
  })

  test('appends the next cursor page and ends when the cursor is null', async () => {
    const first = buildSermon('first', ARTIST)
    const second = buildSermon('second', ARTIST)
    mockFindAll
      .mockResolvedValueOnce(buildPage([first], 'c1'))
      .mockResolvedValueOnce(buildPage([second], null))

    const { result } = await renderHookWithProviders(() => usePreacherSermons(ARTIST))
    await flushAsync()

    expect(result.current.isLoading).toBe(false)
    expect(result.current.hasMore).toBe(true)

    await act(async () => {
      await result.current.loadMore()
    })

    expect(result.current.items.map(sermon => sermon.id)).toEqual(['first', 'second'])
    expect(result.current.hasMore).toBe(false)
    expect(mockFindAll).toHaveBeenNthCalledWith(2, {
      cursor: 'c1',
      search: ARTIST,
      take: PAGE_SIZE,
    })
  })

  test('keeps paging while a page has no exact-artist matches', async () => {
    const unrelated = buildSermon('unrelated', PREACHER_NAME)
    const exact = buildSermon('exact', ARTIST)
    mockFindAll
      .mockResolvedValueOnce(buildPage([unrelated], 'c1'))
      .mockResolvedValueOnce(buildPage([exact], null))

    const { result } = await renderHookWithProviders(() => usePreacherSermons(ARTIST))
    await flushAsync()

    expect(result.current.isLoading).toBe(false)
    expect(result.current.items.map(sermon => sermon.id)).toEqual(['exact'])
    expect(mockFindAll).toHaveBeenCalledTimes(2)
    expect(mockFindAll).toHaveBeenNthCalledWith(2, {
      cursor: 'c1',
      search: ARTIST,
      take: PAGE_SIZE,
    })
  })

  test('caps one auto-continue run at ten pages', async () => {
    const unrelated = buildSermon('unrelated', PREACHER_NAME)
    mockFindAll.mockResolvedValue(buildPage([unrelated], 'always-more'))

    const { result } = await renderHookWithProviders(() => usePreacherSermons(ARTIST))
    await flushAsync()

    expect(result.current.isLoading).toBe(false)
    expect(mockFindAll).toHaveBeenCalledTimes(AUTO_CONTINUE_PAGE_LIMIT)
    expect(result.current.items).toEqual([])
    expect(result.current.hasMore).toBe(true)
  })

  test('flags a failed loadMore and recovers on retry', async () => {
    const first = buildSermon('first', ARTIST)
    const second = buildSermon('second', ARTIST)
    mockFindAll
      .mockResolvedValueOnce(buildPage([first], 'c1'))
      .mockRejectedValueOnce(new Error('network'))
      .mockResolvedValueOnce(buildPage([second], null))

    const { result } = await renderHookWithProviders(() => usePreacherSermons(ARTIST))
    await flushAsync()

    expect(result.current.isLoading).toBe(false)

    await act(async () => {
      await result.current.loadMore()
    })

    expect(result.current.loadMoreFailed).toBe(true)

    await act(async () => {
      await result.current.loadMore()
    })

    expect(result.current.loadMoreFailed).toBe(false)
    expect(result.current.items.map(sermon => sermon.id)).toEqual(['first', 'second'])
  })

  test('clears previous sermons and enters loading when the artist changes', async () => {
    const secondPage = deferred<APITypes.AllSermonsResponse>()
    mockFindAll
      .mockResolvedValueOnce(buildPage([buildSermon('first', ARTIST)], null))
      .mockReturnValueOnce(secondPage.promise)

    const { rerender, result } = await renderHookWithProviders(
      ({ artist }: { artist: string }) => usePreacherSermons(artist),
      { initialProps: { artist: ARTIST } },
    )
    await flushAsync()
    expect(result.current.items.map(sermon => sermon.id)).toEqual(['first'])

    await rerender({ artist: OTHER_ARTIST })

    expect(result.current.isLoading).toBe(true)
    expect(result.current.items).toEqual([])

    await act(async () => {
      secondPage.resolve(buildPage([buildSermon('second', OTHER_ARTIST)], null))
    })
    await flushAsync()

    expect(result.current.items.map(sermon => sermon.id)).toEqual(['second'])
  })

  test('drops the late response of the previous artist after an artist change', async () => {
    const firstArtistPage = deferred<APITypes.AllSermonsResponse>()
    const secondArtistSermon = buildSermon(SECOND_ARTIST_NAME, OTHER_ARTIST)
    mockFindAll.mockImplementation(({ search }: { search: string }) => {
      if (search === ARTIST) return firstArtistPage.promise

      return Promise.resolve(buildPage([secondArtistSermon], null))
    })

    const { rerender, result } = await renderHookWithProviders(
      ({ artist }: { artist: string }) => usePreacherSermons(artist),
      { initialProps: { artist: ARTIST } },
    )

    await rerender({ artist: OTHER_ARTIST })
    await flushAsync()

    expect(result.current.items.map(sermon => sermon.id)).toEqual([SECOND_ARTIST_NAME])

    await act(async () => {
      firstArtistPage.resolve(buildPage([buildSermon('first-artist', ARTIST)], null))
    })
    await flushAsync()

    expect(result.current.items.map(sermon => sermon.id)).toEqual([SECOND_ARTIST_NAME])
    expect(result.current.hasMore).toBe(false)
  })
})
