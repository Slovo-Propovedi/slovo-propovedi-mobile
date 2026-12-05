import { act, waitFor } from '@testing-library/react-native'
import { coversMocks } from 'shared/api/generated'
import { renderHookWithProviders } from 'shared/mocks'
import { useCovers } from './useCovers'

const mockFetchPage = jest.fn()
const mockReportError = jest.fn()

jest.mock('shared/api', () => ({
  fetchCoversPage: (...args: unknown[]) => mockFetchPage(...args),
}))

jest.mock('shared/model/error-dialog', () => ({
  reportError: (...args: unknown[]) => mockReportError(...args),
}))

const LOAD_ERROR_MESSAGE = 'Не удалось загрузить обложки'
const SORTED_FIRST_ID = 'sorted-first'
const SORTED_SECOND_ID = 'sorted-second'

// The 400ms search debounce runs on a timer; `waitFor` advances it inside act.
jest.useFakeTimers()

jest.mock('expo-router', () => ({
  useFocusEffect: (callback: () => (() => void) | void) => {
    const { useEffect } = jest.requireActual('react') as {
      useEffect: (effect: () => (() => void) | void, deps: unknown[]) => void
    }

    useEffect(callback, [callback])
  },
}))

const buildCover = (id: string) =>
  coversMocks.getCoversControllerCreateResponseMock({ id, label: null })

const page = (items: ReturnType<typeof buildCover>[], total = items.length, offset = 0) => ({
  items,
  limit: 30,
  offset,
  total,
})

const deferred = <T,>() => {
  let resolve!: (value: T) => void
  let reject!: (reason?: unknown) => void
  const promise = new Promise<T>((resolvePromise, rejectPromise) => {
    resolve = resolvePromise
    reject = rejectPromise
  })

  return { promise, reject, resolve }
}

describe('useCovers', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  test('appends the next page until total ends the list', async () => {
    mockFetchPage
      .mockResolvedValueOnce(page([buildCover('first')], 2))
      .mockResolvedValueOnce(page([buildCover('second')], 2, 1))

    const { result } = await renderHookWithProviders(() => useCovers())

    await waitFor(() => expect(result.current.covers).toHaveLength(1))

    await act(async () => {
      await result.current.loadMore()
    })

    expect(result.current.covers.map(cover => cover.id)).toEqual(['first', 'second'])
    expect(mockFetchPage).toHaveBeenLastCalledWith('', 1, 'uploadedAt', 'desc')
    expect(result.current.hasMore).toBe(false)

    await act(async () => {
      await result.current.loadMore()
    })

    expect(mockFetchPage).toHaveBeenCalledTimes(2)
  })

  test('keeps the in-flight first page when the mount debounce echo lands', async () => {
    const firstPage = deferred<ReturnType<typeof page>>()
    mockFetchPage.mockReturnValueOnce(firstPage.promise)

    const { result } = await renderHookWithProviders(() => useCovers())
    expect(result.current.isLoading).toBe(true)

    // The search debounce fires once on mount with the unchanged empty query.
    await act(async () => {
      jest.advanceTimersByTime(400)
    })

    await act(async () => {
      firstPage.resolve(page([buildCover('first')]))
    })

    expect(result.current.covers.map(cover => cover.id)).toEqual(['first'])
    expect(result.current.isLoading).toBe(false)
  })

  test('reloads from offset zero with the debounced search term', async () => {
    mockFetchPage.mockResolvedValue(page([]))

    const { result } = await renderHookWithProviders(() => useCovers())

    await waitFor(() => expect(result.current.isLoading).toBe(false))
    expect(mockFetchPage).toHaveBeenCalledWith('', 0, 'uploadedAt', 'desc')

    await act(async () => {
      result.current.setSearch('Пасха')
      jest.advanceTimersByTime(400)
    })

    await waitFor(() =>
      expect(mockFetchPage).toHaveBeenLastCalledWith('Пасха', 0, 'uploadedAt', 'desc'),
    )
  })

  test('resets the filtered catalog when the search is cleared', async () => {
    mockFetchPage.mockResolvedValue(page([]))

    const { result } = await renderHookWithProviders(() => useCovers())
    await waitFor(() => expect(result.current.isLoading).toBe(false))

    await act(async () => {
      result.current.setSearch('Пасха')
      jest.advanceTimersByTime(400)
    })
    await waitFor(() =>
      expect(mockFetchPage).toHaveBeenLastCalledWith('Пасха', 0, 'uploadedAt', 'desc'),
    )

    await act(async () => {
      result.current.setSearch('')
      jest.advanceTimersByTime(400)
    })

    await waitFor(() => expect(mockFetchPage).toHaveBeenLastCalledWith('', 0, 'uploadedAt', 'desc'))
  })

  test('drops an in-flight loadMore page after a debounced search bumps the generation', async () => {
    const stalePage = deferred<ReturnType<typeof page>>()
    mockFetchPage
      .mockResolvedValueOnce(page([buildCover('first')], 2))
      .mockReturnValueOnce(stalePage.promise)
      .mockResolvedValueOnce(page([buildCover('searched')]))

    const { result } = await renderHookWithProviders(() => useCovers())
    await waitFor(() => expect(result.current.covers).toHaveLength(1))

    let loadMoreDone!: Promise<void>
    await act(async () => {
      loadMoreDone = result.current.loadMore()
    })
    expect(mockFetchPage).toHaveBeenLastCalledWith('', 1, 'uploadedAt', 'desc')

    await act(async () => {
      result.current.setSearch('Пасха')
      jest.advanceTimersByTime(400)
    })
    await waitFor(() =>
      expect(mockFetchPage).toHaveBeenLastCalledWith('Пасха', 0, 'uploadedAt', 'desc'),
    )

    await act(async () => {
      stalePage.resolve(page([buildCover('stale-second')], 2, 1))
      await loadMoreDone
    })

    expect(result.current.covers.map(cover => cover.id)).toEqual(['searched'])
  })

  test('drops an in-flight loadMore page when the sort changes before the reload commits', async () => {
    const stalePage = deferred<ReturnType<typeof page>>()
    const sortedPage = deferred<ReturnType<typeof page>>()
    mockFetchPage
      .mockResolvedValueOnce(page([buildCover('first')], 2))
      .mockReturnValueOnce(stalePage.promise)
      .mockReturnValueOnce(sortedPage.promise)

    const { result } = await renderHookWithProviders(() => useCovers())
    await waitFor(() => expect(result.current.covers).toHaveLength(1))

    let loadMoreDone!: Promise<void>
    await act(async () => {
      loadMoreDone = result.current.loadMore()
    })
    expect(mockFetchPage).toHaveBeenLastCalledWith('', 1, 'uploadedAt', 'desc')

    // The sort change and the stale page resolution happen in the same commit:
    // the setter must invalidate the in-flight page before the reload effect.
    await act(async () => {
      result.current.setSortBy('name')
      stalePage.resolve(page([buildCover('stale-second')], 2, 1))
      await loadMoreDone
    })

    expect(result.current.covers.map(cover => cover.id)).toEqual(['first'])

    await act(async () => {
      sortedPage.resolve(page([buildCover('sorted')]))
    })
    await waitFor(() => expect(result.current.covers.map(cover => cover.id)).toEqual(['sorted']))
  })

  test('surfaces a loadMore error without appending and recovers on retry', async () => {
    mockFetchPage
      .mockResolvedValueOnce(page([buildCover('first')], 2))
      .mockRejectedValueOnce(new Error('network down'))
      .mockResolvedValueOnce(page([buildCover('second')], 2, 1))

    const { result } = await renderHookWithProviders(() => useCovers())
    await waitFor(() => expect(result.current.covers).toHaveLength(1))

    await act(async () => {
      await result.current.loadMore()
    })

    expect(mockReportError).toHaveBeenCalledWith(expect.any(Error), LOAD_ERROR_MESSAGE)
    expect(result.current.covers.map(cover => cover.id)).toEqual(['first'])
    expect(result.current.hasMore).toBe(true)
    expect(result.current.isLoadingMore).toBe(false)

    await act(async () => {
      await result.current.loadMore()
    })

    expect(result.current.covers.map(cover => cover.id)).toEqual(['first', 'second'])
  })

  test('resets the offset to zero on pull-to-refresh', async () => {
    mockFetchPage
      .mockResolvedValueOnce(page([buildCover('first')], 2))
      .mockResolvedValueOnce(page([buildCover('second')], 2, 1))
      .mockResolvedValueOnce(page([buildCover('first')], 2))

    const { result } = await renderHookWithProviders(() => useCovers())

    await waitFor(() => expect(result.current.covers).toHaveLength(1))

    await act(async () => {
      await result.current.loadMore()
    })
    expect(mockFetchPage).toHaveBeenLastCalledWith('', 1, 'uploadedAt', 'desc')

    await act(async () => {
      await result.current.refresh()
    })

    expect(mockFetchPage).toHaveBeenLastCalledWith('', 0, 'uploadedAt', 'desc')
  })

  test('sorts by upload date by default', async () => {
    mockFetchPage.mockResolvedValue(page([]))

    const { result } = await renderHookWithProviders(() => useCovers())

    await waitFor(() => expect(result.current.isLoading).toBe(false))

    expect(result.current.sortBy).toBe('uploadedAt')
    expect(mockFetchPage).toHaveBeenCalledWith('', 0, 'uploadedAt', 'desc')
  })

  test('refetches page one from offset zero with the chosen sort', async () => {
    mockFetchPage
      .mockResolvedValueOnce(page([buildCover('first')], 3))
      .mockResolvedValueOnce(page([buildCover('second')], 3, 1))
      .mockResolvedValueOnce(page([buildCover('sorted')], 1))

    const { result } = await renderHookWithProviders(() => useCovers())
    await waitFor(() => expect(result.current.covers).toHaveLength(1))

    await act(async () => {
      await result.current.loadMore()
    })
    expect(mockFetchPage).toHaveBeenLastCalledWith('', 1, 'uploadedAt', 'desc')

    await act(async () => {
      result.current.setSortBy('name')
    })

    await waitFor(() => expect(mockFetchPage).toHaveBeenLastCalledWith('', 0, 'name', 'asc'))
    expect(result.current.covers.map(cover => cover.id)).toEqual(['sorted'])
    expect(result.current.sortBy).toBe('name')
  })

  test('composes the search term and the chosen sort in both directions', async () => {
    mockFetchPage.mockResolvedValue(page([]))

    const { result } = await renderHookWithProviders(() => useCovers())
    await waitFor(() => expect(result.current.isLoading).toBe(false))

    await act(async () => {
      result.current.setSearch('Пасха')
      jest.advanceTimersByTime(400)
    })
    await waitFor(() =>
      expect(mockFetchPage).toHaveBeenLastCalledWith('Пасха', 0, 'uploadedAt', 'desc'),
    )

    await act(async () => {
      result.current.setSortBy('id')
    })
    await waitFor(() => expect(mockFetchPage).toHaveBeenLastCalledWith('Пасха', 0, 'id', 'desc'))

    await act(async () => {
      result.current.setSearch('Рождество')
      jest.advanceTimersByTime(400)
    })
    await waitFor(() =>
      expect(mockFetchPage).toHaveBeenLastCalledWith('Рождество', 0, 'id', 'desc'),
    )
  })

  test('keeps paging with the new sort until total ends the list', async () => {
    mockFetchPage
      .mockResolvedValueOnce(page([buildCover('first')], 1))
      .mockResolvedValueOnce(page([buildCover(SORTED_FIRST_ID)], 2))
      .mockResolvedValueOnce(page([buildCover(SORTED_SECOND_ID)], 2, 1))

    const { result } = await renderHookWithProviders(() => useCovers())
    await waitFor(() => expect(result.current.covers).toHaveLength(1))

    await act(async () => {
      result.current.setSortBy('name')
    })
    await waitFor(() =>
      expect(result.current.covers.map(cover => cover.id)).toEqual([SORTED_FIRST_ID]),
    )

    await act(async () => {
      await result.current.loadMore()
    })
    expect(mockFetchPage).toHaveBeenLastCalledWith('', 1, 'name', 'asc')
    expect(result.current.covers.map(cover => cover.id)).toEqual([
      SORTED_FIRST_ID,
      SORTED_SECOND_ID,
    ])
    expect(result.current.hasMore).toBe(false)

    await act(async () => {
      await result.current.loadMore()
    })
    expect(mockFetchPage).toHaveBeenCalledTimes(3)
  })

  test('reloads page one in the opposite direction when the direction is toggled', async () => {
    mockFetchPage.mockResolvedValue(page([]))

    const { result } = await renderHookWithProviders(() => useCovers())
    await waitFor(() => expect(result.current.isLoading).toBe(false))
    expect(result.current.order).toBe('desc')
    expect(mockFetchPage).toHaveBeenLastCalledWith('', 0, 'uploadedAt', 'desc')

    await act(async () => {
      result.current.toggleOrder()
    })

    await waitFor(() => expect(mockFetchPage).toHaveBeenLastCalledWith('', 0, 'uploadedAt', 'asc'))
    expect(result.current.order).toBe('asc')
  })

  test('keeps the user direction when the sort key changes', async () => {
    mockFetchPage.mockResolvedValue(page([]))

    const { result } = await renderHookWithProviders(() => useCovers())
    await waitFor(() => expect(result.current.isLoading).toBe(false))

    await act(async () => {
      result.current.toggleOrder()
    })
    await waitFor(() => expect(mockFetchPage).toHaveBeenLastCalledWith('', 0, 'uploadedAt', 'asc'))

    // `id` defaults to descending, but the explicit user choice is authoritative.
    await act(async () => {
      result.current.setSortBy('id')
    })

    await waitFor(() => expect(mockFetchPage).toHaveBeenLastCalledWith('', 0, 'id', 'asc'))
    expect(result.current.order).toBe('asc')
  })

  test('keeps per-key defaults before the first manual direction toggle', async () => {
    mockFetchPage.mockResolvedValue(page([]))

    const { result } = await renderHookWithProviders(() => useCovers())
    await waitFor(() => expect(result.current.isLoading).toBe(false))

    await act(async () => {
      result.current.setSortBy('name')
    })
    await waitFor(() => expect(mockFetchPage).toHaveBeenLastCalledWith('', 0, 'name', 'asc'))
    expect(result.current.order).toBe('asc')

    await act(async () => {
      result.current.setSortBy('id')
    })
    await waitFor(() => expect(mockFetchPage).toHaveBeenLastCalledWith('', 0, 'id', 'desc'))
    expect(result.current.order).toBe('desc')
  })

  test('composes the direction with search and sort, keeping it across sort changes', async () => {
    mockFetchPage.mockResolvedValue(page([]))

    const { result } = await renderHookWithProviders(() => useCovers())
    await waitFor(() => expect(result.current.isLoading).toBe(false))

    await act(async () => {
      result.current.setSearch('Пасха')
      jest.advanceTimersByTime(400)
    })
    await waitFor(() =>
      expect(mockFetchPage).toHaveBeenLastCalledWith('Пасха', 0, 'uploadedAt', 'desc'),
    )

    // Two toggles leave the explicit direction on `desc`, which differs from the
    // `name` default — a sort change must not silently switch it to `asc`.
    await act(async () => {
      result.current.toggleOrder()
    })
    await waitFor(() =>
      expect(mockFetchPage).toHaveBeenLastCalledWith('Пасха', 0, 'uploadedAt', 'asc'),
    )
    await act(async () => {
      result.current.toggleOrder()
    })
    await waitFor(() =>
      expect(mockFetchPage).toHaveBeenLastCalledWith('Пасха', 0, 'uploadedAt', 'desc'),
    )

    await act(async () => {
      result.current.setSortBy('name')
    })
    await waitFor(() => expect(mockFetchPage).toHaveBeenLastCalledWith('Пасха', 0, 'name', 'desc'))

    await act(async () => {
      result.current.toggleOrder()
    })
    await waitFor(() => expect(mockFetchPage).toHaveBeenLastCalledWith('Пасха', 0, 'name', 'asc'))
  })

  test('keeps paging with the toggled direction until total ends the list', async () => {
    mockFetchPage
      .mockResolvedValueOnce(page([buildCover('first')], 2))
      .mockResolvedValueOnce(page([buildCover(SORTED_FIRST_ID)], 2))
      .mockResolvedValueOnce(page([buildCover(SORTED_SECOND_ID)], 2, 1))

    const { result } = await renderHookWithProviders(() => useCovers())
    await waitFor(() => expect(result.current.covers).toHaveLength(1))

    await act(async () => {
      result.current.toggleOrder()
    })
    await waitFor(() =>
      expect(result.current.covers.map(cover => cover.id)).toEqual([SORTED_FIRST_ID]),
    )

    await act(async () => {
      await result.current.loadMore()
    })

    expect(mockFetchPage).toHaveBeenLastCalledWith('', 1, 'uploadedAt', 'asc')
    expect(result.current.covers.map(cover => cover.id)).toEqual([
      SORTED_FIRST_ID,
      SORTED_SECOND_ID,
    ])
    expect(result.current.hasMore).toBe(false)
  })
})
