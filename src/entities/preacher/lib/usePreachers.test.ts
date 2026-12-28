import { act, waitFor } from '@testing-library/react-native'
import { type APITypes } from 'shared/api'
import { preachersMocks } from 'shared/api/generated'
import { renderHookWithProviders } from 'shared/mocks'
import { usePreachers } from './usePreachers'

const mockFindAll = jest.fn()
const mockReportError = jest.fn()

jest.mock('shared/api', () => ({
  preachersApi: { getPreachers: () => ({ preacherControllerFindAll: mockFindAll }) },
}))

jest.mock('shared/model/error-dialog', () => ({
  reportError: (...args: unknown[]) => mockReportError(...args),
}))

// The 300ms search debounce runs on a timer; `waitFor` advances it inside act.
jest.useFakeTimers()

// The hook renders the full provider graph; a cold Jest cache can exceed the
// default 15s per test.
jest.setTimeout(30_000)

const PAGE_SIZE = 20
const SEARCH_DEBOUNCE_MS = 300
const LOAD_ERROR_MESSAGE = 'Не удалось загрузить проповедников'

const buildPreacher = (id: string) =>
  preachersMocks.getPreacherControllerFindOneResponseMock({
    avatar: null,
    id,
    name: `Preacher ${id}`,
  })

const buildResponse = (
  preachers: APITypes.PreacherEntity[],
  count = preachers.length,
): APITypes.AllPreachersResponse =>
  preachersMocks.getPreacherControllerFindAllResponseMock({ count, preachers })

const deferred = <T>() => {
  let resolve!: (value: T) => void
  const promise = new Promise<T>(res => {
    resolve = res
  })

  return { promise, resolve }
}

describe('usePreachers', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  test('loads and maps the first page of preachers', async () => {
    const first = buildPreacher('first')
    const second = buildPreacher('second')
    const pending = deferred<APITypes.AllPreachersResponse>()
    mockFindAll.mockReturnValue(pending.promise)

    const { result } = await renderHookWithProviders(() => usePreachers())

    expect(result.current.isLoading).toBe(true)

    await act(async () => {
      pending.resolve(buildResponse([first, second]))
    })
    await waitFor(() => expect(result.current.isLoading).toBe(false))

    expect(result.current.preachers).toEqual([
      { avatar: null, id: 'first', name: 'Preacher first' },
      { avatar: null, id: 'second', name: 'Preacher second' },
    ])
    expect(result.current.hasMore).toBe(false)
    expect(result.current.isLoadingMore).toBe(false)
    expect(result.current.isError).toBe(false)
    expect(mockFindAll).toHaveBeenCalledWith({ search: undefined })
  })

  test('caps the first page and reveals the next page on loadMore', async () => {
    const preachers = Array.from({ length: PAGE_SIZE + 1 }, (_, index) =>
      buildPreacher(`p${index}`),
    )
    mockFindAll.mockResolvedValue(buildResponse(preachers))

    const { result } = await renderHookWithProviders(() => usePreachers())
    await waitFor(() => expect(result.current.isLoading).toBe(false))

    expect(result.current.preachers).toHaveLength(PAGE_SIZE)
    expect(result.current.hasMore).toBe(true)

    await act(async () => {
      result.current.loadMore()
    })

    expect(result.current.preachers).toHaveLength(PAGE_SIZE + 1)
    expect(result.current.preachers.at(-1)?.id).toBe(`p${PAGE_SIZE}`)
    expect(result.current.hasMore).toBe(false)
    expect(mockFindAll).toHaveBeenCalledTimes(1)
  })

  test('refetches with the search param after the debounce', async () => {
    mockFindAll.mockResolvedValue(buildResponse([]))

    const { rerender, result } = await renderHookWithProviders(
      ({ search }: { search: string }) => usePreachers(search),
      { initialProps: { search: '' } },
    )
    await waitFor(() => expect(result.current.isLoading).toBe(false))
    expect(mockFindAll).toHaveBeenCalledWith({ search: undefined })

    await rerender({ search: 'Пётр' })
    expect(mockFindAll).toHaveBeenCalledTimes(1)

    await act(async () => {
      jest.advanceTimersByTime(SEARCH_DEBOUNCE_MS)
    })

    await waitFor(() => expect(mockFindAll).toHaveBeenLastCalledWith({ search: 'Пётр' }))
  })

  test('discards a stale response after the search changed', async () => {
    const stale = deferred<APITypes.AllPreachersResponse>()
    const fresh = buildPreacher('fresh')
    mockFindAll.mockReturnValueOnce(stale.promise).mockResolvedValue(buildResponse([fresh]))

    const { rerender, result } = await renderHookWithProviders(
      ({ search }: { search: string }) => usePreachers(search),
      { initialProps: { search: '' } },
    )

    await rerender({ search: 'new' })
    await act(async () => {
      jest.advanceTimersByTime(SEARCH_DEBOUNCE_MS)
    })
    await waitFor(() => expect(result.current.preachers.map(p => p.id)).toEqual(['fresh']))

    await act(async () => {
      stale.resolve(buildResponse([buildPreacher('stale')]))
    })

    expect(result.current.preachers.map(p => p.id)).toEqual(['fresh'])
  })

  test('refresh refetches without clearing the current rows', async () => {
    const first = buildPreacher('first')
    const refreshed = buildPreacher('refreshed')
    mockFindAll
      .mockResolvedValueOnce(buildResponse([first]))
      .mockResolvedValueOnce(buildResponse([refreshed]))

    const { result } = await renderHookWithProviders(() => usePreachers())
    await waitFor(() => expect(result.current.preachers.map(p => p.id)).toEqual(['first']))

    await act(async () => {
      result.current.refresh()
    })

    await waitFor(() => expect(result.current.preachers.map(p => p.id)).toEqual(['refreshed']))
    expect(result.current.isRefreshing).toBe(false)
    expect(mockFindAll).toHaveBeenCalledTimes(2)
  })

  test('reports a failed first page and exposes the error state', async () => {
    const error = new Error('network')
    mockFindAll.mockRejectedValue(error)

    const { result } = await renderHookWithProviders(() => usePreachers())

    await waitFor(() => expect(result.current.isLoading).toBe(false))

    expect(result.current.isError).toBe(true)
    expect(result.current.preachers).toEqual([])
    expect(mockReportError).toHaveBeenCalledWith(error, LOAD_ERROR_MESSAGE)
  })
})
