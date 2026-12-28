import { faker } from '@faker-js/faker'
import { act } from '@testing-library/react-native'
import { mapAllSermonsResponse, type SermonData } from 'entities/sermon'
import { playlistsMocks, preachersMocks, sermonsMocks } from 'shared/api/generated'
import {
  mockConsole,
  renderHookWithProviders,
  setupFakeTimers,
  teardownFakeTimers,
} from 'shared/mocks'
import { usePagedSearch } from './usePagedSearch'

const mockSermonFindAll = jest.fn()
const mockPlaylistFindAll = jest.fn()
const mockPreacherFindAll = jest.fn()
const mockGetCachedSearchResults = jest.fn()
const mockSetCachedSearchResults = jest.fn()
const mockGetCachedPlaylistSearch = jest.fn()
const mockSetCachedPlaylistSearch = jest.fn()

jest.mock('shared/api', () => ({
  playlistsApi: {
    getPlaylists: () => ({ playlistControllerFindAll: mockPlaylistFindAll }),
  },
  preachersApi: {
    getPreachers: () => ({ preacherControllerFindAll: mockPreacherFindAll }),
  },
  sermonsApi: {
    getSermons: () => ({ sermonControllerFindAll: mockSermonFindAll }),
  },
}))

// The feature barrel re-exports the player-coupled search UI; this pure hook
// test only needs the model/source surface.
jest.mock('entities/player', () => ({
  usePlayNewSermon: jest.fn(),
}))

jest.mock('features/sermon-search/lib/searchCache', () => ({
  getCachedSearchResults: (...args: unknown[]) => mockGetCachedSearchResults(...args),
  setCachedSearchResults: (...args: unknown[]) => mockSetCachedSearchResults(...args),
}))

jest.mock('features/sermon-search/lib/playlistSearchCache', () => ({
  getCachedPlaylistSearch: (...args: unknown[]) => mockGetCachedPlaylistSearch(...args),
  setCachedPlaylistSearch: (...args: unknown[]) => mockSetCachedPlaylistSearch(...args),
}))

jest.setTimeout(30_000)

type PlaylistEntity = ReturnType<typeof playlistsMocks.getPlaylistControllerCreateResponseMock>
type SermonEntity = ReturnType<typeof sermonsMocks.getSermonControllerFindOneResponseMock>

const buildSermonPage = (sermons: SermonEntity[], nextCursor: null | string = null) =>
  sermonsMocks.getSermonControllerFindAllResponseMock({ nextCursor, sermons })

const buildPlaylistPage = (playlists: PlaylistEntity[], count: number) =>
  playlistsMocks.getPlaylistControllerFindAllResponseMock({ count, playlists })

const buildPreacherPage = (
  preachers: ReturnType<typeof preachersMocks.getPreacherControllerFindOneResponseMock>[],
) =>
  preachersMocks.getPreacherControllerFindAllResponseMock({
    count: preachers.length,
    preachers,
  })

const buildSermonData = (sermon: SermonEntity): SermonData =>
  mapAllSermonsResponse(buildSermonPage([sermon]))[0]

const QUERY = 'вера'
const DEBOUNCE_SETTLE_MS = 500
const FLUSH_TURNS = 20

describe('usePagedSearch', () => {
  let fakerIntSpy: jest.SpyInstance

  beforeAll(() => {
    // The generated Mocks factories build a deeply nested default response
    // (sections → playlists → sermons → preachers) before spreading the
    // override, so their 1..10 array sizes explode into tens of thousands of
    // discarded faker values per call. Pin the length generator to 1 so the
    // discarded default stays tiny; real values come from the overrides.
    fakerIntSpy = jest.spyOn(faker.number, 'int').mockReturnValue(1)
  })

  afterAll(() => {
    fakerIntSpy.mockRestore()
  })

  beforeEach(() => {
    setupFakeTimers()
    jest.clearAllMocks()
    mockSermonFindAll.mockResolvedValue(buildSermonPage([]))
    mockPlaylistFindAll.mockResolvedValue(buildPlaylistPage([], 0))
    mockPreacherFindAll.mockResolvedValue(buildPreacherPage([]))
    mockGetCachedSearchResults.mockResolvedValue(undefined)
    mockSetCachedSearchResults.mockResolvedValue(undefined)
    mockGetCachedPlaylistSearch.mockResolvedValue(undefined)
    mockSetCachedPlaylistSearch.mockResolvedValue(undefined)
  })

  afterEach(() => {
    teardownFakeTimers()
  })

  // Lets sequential promise chains (fetch → map → setState) finish inside act
  // without waitFor's fake-timer/act interleaving under full-suite load.
  const flushAsync = async () => {
    for (let turn = 0; turn < FLUSH_TURNS; turn += 1)
      await act(async () => {
        await Promise.resolve()
      })
  }

  const settleDebounce = async () => {
    await act(async () => {
      await jest.advanceTimersByTimeAsync(DEBOUNCE_SETTLE_MS)
    })
    await flushAsync()
  }

  test('does not fetch below the minimum query length', async () => {
    const { result } = await renderHookWithProviders(() => usePagedSearch('в'))

    await settleDebounce()

    expect(mockSermonFindAll).not.toHaveBeenCalled()
    expect(mockPlaylistFindAll).not.toHaveBeenCalled()
    expect(mockPreacherFindAll).not.toHaveBeenCalled()
    expect(result.current.sermons).toMatchObject({ hasMore: false, isLoading: false, items: [] })
    expect(result.current.preachers).toMatchObject({
      hasMore: false,
      isLoading: false,
      items: [],
    })
  })

  test('fetches all groups after the debounce and maps preachers from the catalog', async () => {
    const sermon = sermonsMocks.getSermonControllerFindOneResponseMock({ artist: 'Вера' })
    const other = sermonsMocks.getSermonControllerFindOneResponseMock({ artist: 'Пётр' })
    const playlist = playlistsMocks.getPlaylistControllerCreateResponseMock()
    const preacher = preachersMocks.getPreacherControllerFindOneResponseMock({
      avatar: null,
      name: 'Вера',
    })
    mockSermonFindAll.mockResolvedValue(buildSermonPage([sermon, other]))
    mockPlaylistFindAll.mockResolvedValue(buildPlaylistPage([playlist], 1))
    mockPreacherFindAll.mockResolvedValue(buildPreacherPage([preacher]))

    const { result } = await renderHookWithProviders(() => usePagedSearch(QUERY))

    await settleDebounce()

    expect(result.current.sermons.items).toHaveLength(2)
    expect(mockSermonFindAll).toHaveBeenCalledWith({ search: QUERY, take: 20 })
    expect(mockPlaylistFindAll).toHaveBeenCalledWith({ limit: 20, page: 1, search: QUERY })
    expect(mockPreacherFindAll).toHaveBeenCalledWith({ search: QUERY })
    expect(result.current.playlists.items.map(item => item.id)).toEqual([playlist.id])
    expect(result.current.preachers.items).toEqual([
      { avatar: preacher.avatar, id: preacher.id, name: preacher.name },
    ])
  })

  test('keeps preachers empty when the catalog request fails', async () => {
    mockConsole('error')
    mockPreacherFindAll.mockRejectedValue(new Error('offline'))

    const { result } = await renderHookWithProviders(() => usePagedSearch(QUERY))

    await settleDebounce()

    expect(result.current.preachers.isLoading).toBe(false)
    expect(result.current.preachers.items).toEqual([])
  })

  test('caches the first network page', async () => {
    mockSermonFindAll.mockResolvedValue(
      buildSermonPage([sermonsMocks.getSermonControllerFindOneResponseMock()]),
    )

    await renderHookWithProviders(() => usePagedSearch(QUERY))

    await settleDebounce()

    expect(mockSetCachedSearchResults).toHaveBeenCalled()
  })

  test('loads the next sermon page through the cursor and appends it', async () => {
    const first = sermonsMocks.getSermonControllerFindOneResponseMock({ artist: 'Иван' })
    const second = sermonsMocks.getSermonControllerFindOneResponseMock({ artist: 'Пётр' })
    mockSermonFindAll
      .mockResolvedValueOnce(buildSermonPage([first], 'cursor-1'))
      .mockResolvedValueOnce(buildSermonPage([second]))

    const { result } = await renderHookWithProviders(() => usePagedSearch(QUERY))
    await settleDebounce()
    expect(result.current.sermons.items).toHaveLength(1)
    expect(result.current.sermons.hasMore).toBe(true)

    await act(async () => {
      result.current.sermons.loadMore()
    })
    await flushAsync()

    expect(result.current.sermons.items).toHaveLength(2)
    expect(mockSermonFindAll).toHaveBeenLastCalledWith({
      cursor: 'cursor-1',
      search: QUERY,
      take: 20,
    })
    expect(result.current.sermons.items.map(item => item.id)).toEqual([first.id, second.id])
    expect(result.current.sermons.hasMore).toBe(false)
  })

  test('loads the next playlist page and stops when the count is reached', async () => {
    const first = playlistsMocks.getPlaylistControllerCreateResponseMock()
    const second = playlistsMocks.getPlaylistControllerCreateResponseMock()
    const third = playlistsMocks.getPlaylistControllerCreateResponseMock()
    mockPlaylistFindAll
      .mockResolvedValueOnce(buildPlaylistPage([first, second], 3))
      .mockResolvedValueOnce(buildPlaylistPage([third], 3))

    const { result } = await renderHookWithProviders(() => usePagedSearch(QUERY))
    await settleDebounce()
    expect(result.current.playlists.items).toHaveLength(2)
    expect(result.current.playlists.hasMore).toBe(true)

    await act(async () => {
      result.current.playlists.loadMore()
    })
    await flushAsync()

    expect(result.current.playlists.items).toHaveLength(3)
    expect(mockPlaylistFindAll).toHaveBeenLastCalledWith({ limit: 20, page: 2, search: QUERY })
    expect(result.current.playlists.hasMore).toBe(false)
  })

  test('falls back to the cached first sermon page when the network fails', async () => {
    mockConsole('error')
    const cached = buildSermonData(sermonsMocks.getSermonControllerFindOneResponseMock())
    mockSermonFindAll.mockRejectedValue(new Error('offline'))
    mockGetCachedSearchResults.mockResolvedValue([cached])

    const { result } = await renderHookWithProviders(() => usePagedSearch(QUERY))

    await settleDebounce()

    expect(result.current.sermons.items).toHaveLength(1)
    expect(result.current.sermons.items[0].id).toBe(cached.id)
    expect(result.current.sermons.hasMore).toBe(false)
  })

  test('drops a stale response from an older query', async () => {
    const fresh = sermonsMocks.getSermonControllerFindOneResponseMock()
    const stale = sermonsMocks.getSermonControllerFindOneResponseMock()
    let resolveFirst!: (value: unknown) => void
    mockSermonFindAll
      .mockImplementationOnce(
        () =>
          new Promise(resolve => {
            resolveFirst = resolve
          }),
      )
      .mockResolvedValueOnce(buildSermonPage([fresh]))

    const { rerender, result } = await renderHookWithProviders(
      ({ query }: { query: string }) => usePagedSearch(query),
      { initialProps: { query: 'вера' } },
    )
    await settleDebounce()
    expect(mockSermonFindAll).toHaveBeenCalledTimes(1)

    await rerender({ query: 'любовь' })
    await settleDebounce()
    expect(result.current.sermons.items[0]?.id).toBe(fresh.id)

    await act(async () => {
      resolveFirst(buildSermonPage([stale]))
    })
    await flushAsync()

    expect(result.current.sermons.items.map(item => item.id)).toEqual([fresh.id])
  })
})
