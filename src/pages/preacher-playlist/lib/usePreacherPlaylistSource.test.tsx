import { act, waitFor } from '@testing-library/react-native'
import { type SermonData } from 'entities/sermon'
import { type APITypes } from 'shared/api'
import { preachersMocks } from 'shared/api/generated'
import { renderHookWithProviders } from 'shared/mocks'
import { type PreacherPressTarget } from 'shared/routing'
import { usePreacherPlaylistSource } from './usePreacherPlaylistSource'

const mockUsePreacherSermons = jest.fn()
const mockFindAll = jest.fn()
const mockFindOne = jest.fn()
const mockReportError = jest.fn()

jest.mock('../../preacher/lib/usePreacherSermons', () => ({
  usePreacherSermons: (...args: unknown[]) => mockUsePreacherSermons(...args),
}))

jest.mock('shared/api', () => ({
  preachersApi: {
    getPreachers: () => ({
      preacherControllerFindAll: (...args: unknown[]) => mockFindAll(...args),
      preacherControllerFindOne: (...args: unknown[]) => mockFindOne(...args),
    }),
  },
}))

jest.mock('shared/model/error-dialog', () => ({
  reportError: (...args: unknown[]) => mockReportError(...args),
}))

const ARTIST = 'Вовк Андрей Александрович'

interface PreacherSermonsState {
  hasMore: boolean
  isLoading: boolean
  isLoadingMore: boolean
  items: SermonData[]
  loadMore: jest.Mock<Promise<void>, []>
  loadMoreFailed: boolean
}

const createState = (overrides: Partial<PreacherSermonsState> = {}): PreacherSermonsState => ({
  hasMore: false,
  isLoading: false,
  isLoadingMore: false,
  items: [],
  loadMore: jest.fn<Promise<void>, []>(),
  loadMoreFailed: false,
  ...overrides,
})

const buildSermon = (id: string): SermonData => ({
  artist: ARTIST,
  artwork: null,
  id,
  title: `Проповедь ${id}`,
})

const buildPreacher = (overrides: Partial<APITypes.PreacherEntity> = {}) =>
  preachersMocks.getPreacherControllerFindOneResponseMock(overrides)

const buildAllResponse = (preachers: APITypes.PreacherEntity[]) =>
  preachersMocks.getPreacherControllerFindAllResponseMock({
    count: preachers.length,
    preachers,
  })

const deferred = <T,>() => {
  let resolve!: (value: T) => void
  const promise = new Promise<T>(res => {
    resolve = res
  })

  return { promise, resolve }
}

const renderSource = (target: null | PreacherPressTarget) =>
  renderHookWithProviders(
    ({ value }: { value: null | PreacherPressTarget }) => usePreacherPlaylistSource(value),
    { initialProps: { value: target } },
  )

const renderResolvedSource = async (target: PreacherPressTarget) => {
  const rendered = await renderSource(target)
  await act(async () => {})
  return rendered
}

describe('usePreacherPlaylistSource', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockFindAll.mockResolvedValue(buildAllResponse([buildPreacher({ name: ARTIST })]))
    mockUsePreacherSermons.mockReturnValue(createState())
  })

  test('resolves a preacher uuid and builds the virtual playlist from its sermons', async () => {
    const preacher = buildPreacher({ name: 'Пётр Петров' })
    const items = [buildSermon('s1'), buildSermon('s2')]
    mockFindOne.mockResolvedValue(preacher)
    mockUsePreacherSermons.mockReturnValue(createState({ items }))

    const { result } = await renderResolvedSource({ preacher: preacher.id })

    expect(mockFindOne).toHaveBeenCalledWith(preacher.id)
    expect(mockFindAll).not.toHaveBeenCalled()
    expect(mockUsePreacherSermons).toHaveBeenLastCalledWith(preacher.name)
    expect(result.current.isLoading).toBe(false)
    expect(result.current.playlist).toMatchObject({
      artwork: null,
      sermons: items,
      title: preacher.name,
    })
    expect(result.current.playlist?.id).toBeTruthy()
  })

  test('keeps the progressive loading state while the preacher uuid resolves', async () => {
    const preacher = buildPreacher({ name: 'Пётр Петров' })
    const pending = deferred<APITypes.PreacherEntity>()
    mockFindOne.mockReturnValue(pending.promise)

    const { result } = await renderSource({ preacher: preacher.id })

    expect(result.current.isLoading).toBe(true)
    expect(result.current.playlist).toBeUndefined()

    await act(async () => {
      pending.resolve(preacher)
    })

    await waitFor(() => expect(result.current.playlist?.title).toBe(preacher.name))
  })

  test('reports a failed uuid resolution and returns no playlist', async () => {
    mockFindOne.mockRejectedValue(new Error('not found'))

    const { result } = await renderSource({ preacher: 'missing-preacher' })

    await waitFor(() => expect(result.current.isLoading).toBe(false))
    expect(result.current.playlist).toBeUndefined()
    expect(mockReportError).toHaveBeenCalled()
  })

  test('resolves an artist fallback through the exact-name preacher search', async () => {
    const partial = buildPreacher({ name: `${ARTIST} младший` })
    const exact = buildPreacher({ name: ARTIST })
    const items = [buildSermon('s1')]
    mockFindAll.mockResolvedValue(buildAllResponse([partial, exact]))
    mockUsePreacherSermons.mockReturnValue(createState({ items }))

    const { result } = await renderResolvedSource({ artist: ARTIST })

    expect(mockFindAll).toHaveBeenCalledWith({ search: ARTIST })
    expect(mockFindOne).not.toHaveBeenCalled()
    expect(mockUsePreacherSermons).toHaveBeenLastCalledWith(exact.name)
    expect(result.current.playlist).toMatchObject({ sermons: items, title: exact.name })
  })

  test('returns no playlist when the artist does not exactly match a preacher', async () => {
    mockFindAll.mockResolvedValue(buildAllResponse([buildPreacher({ name: `${ARTIST} младший` })]))

    const { result } = await renderSource({ artist: ARTIST })

    await waitFor(() => expect(result.current.isLoading).toBe(false))
    expect(result.current.playlist).toBeUndefined()
  })

  test('does not resolve or fetch for an empty target', async () => {
    const { result } = await renderSource(null)

    expect(mockFindAll).not.toHaveBeenCalled()
    expect(mockFindOne).not.toHaveBeenCalled()
    expect(mockUsePreacherSermons).toHaveBeenCalledWith('')
    expect(result.current.playlist).toBeUndefined()
    expect(result.current.isLoading).toBe(false)
  })

  test('is loading while the sermon source reports a pending page', async () => {
    mockUsePreacherSermons.mockReturnValue(createState({ isLoading: true }))

    const { result } = await renderResolvedSource({ artist: ARTIST })

    expect(result.current.isLoading).toBe(true)
  })

  test('does not fetch the following pages on its own', async () => {
    const loadMore = jest.fn<Promise<void>, []>()
    mockUsePreacherSermons.mockReturnValue(
      createState({ hasMore: true, items: [buildSermon('s1')], loadMore }),
    )

    const { result } = await renderResolvedSource({ artist: ARTIST })

    expect(loadMore).not.toHaveBeenCalled()
    expect(result.current.isLoading).toBe(false)
    expect(result.current.hasMore).toBe(true)
    expect(result.current.playlist?.sermons.map(sermon => sermon.id)).toEqual(['s1'])
  })

  test('loads the next page only through loadMore', async () => {
    const loadMore = jest.fn<Promise<void>, []>().mockResolvedValue(undefined)
    mockUsePreacherSermons.mockReturnValue(createState({ hasMore: true, loadMore }))

    const { result } = await renderResolvedSource({ artist: ARTIST })
    await result.current.loadMore()

    expect(loadMore).toHaveBeenCalledTimes(1)
  })

  test('merges loaded pages into the playlist', async () => {
    mockUsePreacherSermons.mockReturnValue(
      createState({ hasMore: true, items: [buildSermon('s1')] }),
    )

    const { rerender, result } = await renderResolvedSource({ artist: ARTIST })
    expect(result.current.isLoading).toBe(false)

    mockUsePreacherSermons.mockReturnValue(
      createState({ hasMore: false, items: [buildSermon('s1'), buildSermon('s2')] }),
    )
    await rerender({ value: { artist: ARTIST } })

    expect(result.current.isLoading).toBe(false)
    expect(result.current.playlist?.sermons.map(sermon => sermon.id)).toEqual(['s1', 's2'])
  })

  test('reports a next-page load separately from the first-page loading', async () => {
    mockUsePreacherSermons.mockReturnValue(
      createState({ hasMore: true, isLoadingMore: true, items: [buildSermon('s1')] }),
    )

    const { result } = await renderResolvedSource({ artist: ARTIST })

    expect(result.current.isLoading).toBe(false)
    expect(result.current.isLoadingMore).toBe(true)
    expect(result.current.playlist?.sermons.map(sermon => sermon.id)).toEqual(['s1'])
  })

  test('returns no playlist for a blank artist', async () => {
    const { result } = await renderSource({ artist: '   ' })

    expect(mockFindAll).not.toHaveBeenCalled()
    expect(result.current.playlist).toBeUndefined()
    expect(result.current.isLoading).toBe(false)
  })
})
