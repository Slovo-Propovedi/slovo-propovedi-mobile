import AsyncStorage from '@react-native-async-storage/async-storage'
import { createCtx } from '@reatom/framework'
import { act, waitFor } from '@testing-library/react-native'
import {
  mapPreacherEntityToPreacherItem,
  readCachedPreacherIdentity,
  rememberPreacherHandoff,
  writeCachedPreacherIdentity,
} from 'entities/preacher'
import { type SermonData } from 'entities/sermon'
import { type APITypes } from 'shared/api'
import { preachersMocks, sermonsMocks } from 'shared/api/generated'
import { renderHookWithProviders } from 'shared/mocks'
import { type PreacherPressTarget } from 'shared/routing'
import { usePreacherPlaylistSource } from './usePreacherPlaylistSource'

const mockUsePreacherSermons = jest.fn()
const mockFindAll = jest.fn()
const mockFindOne = jest.fn()
const mockFindSermons = jest.fn()
const mockReportError = jest.fn()

jest.mock('../../preacher/lib/usePreacherSermons', () => ({
  usePreacherSermons: (...args: unknown[]) => mockUsePreacherSermons(...args),
}))

jest.mock('shared/api', () => ({
  preachersApi: {
    getPreachers: () => ({
      preacherControllerFindAll: (...args: unknown[]) => mockFindAll(...args),
      preacherControllerFindOne: (...args: unknown[]) => mockFindOne(...args),
      preacherControllerFindSermons: (...args: unknown[]) => mockFindSermons(...args),
    }),
  },
}))

jest.mock('shared/model/error-dialog', () => ({
  reportError: (...args: unknown[]) => mockReportError(...args),
}))

const ARTIST = 'Вовк Андрей Александрович'
const PREACHER_PAGE_SIZE = 20
const PREACHER_NAME = 'Пётр Петров'

// One factory call per file: the generated mock builds the whole nested
// sermon/playlist graph on every call, so pages and sermons derive from one
// module-level template instead of regenerating it per fixture.
const PAGE_TEMPLATE = sermonsMocks.getSermonControllerFindAllResponseMock()
const SERMON_TEMPLATE = PAGE_TEMPLATE.sermons[0]

const buildServerSermon = (id: string, artist: string): APITypes.SermonEntity => ({
  ...SERMON_TEMPLATE,
  artist,
  id,
})

const buildSermonsPage = (
  sermons: APITypes.SermonEntity[],
  nextCursor: null | string = null,
): APITypes.AllSermonsResponse => ({ ...PAGE_TEMPLATE, nextCursor, sermons })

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

// Flushes the sequential promise chain of the source (identity resolution then
// the sermon page) and lets React commit each state update.
const flushAsync = async () => {
  for (let turn = 0; turn < 10; turn += 1)
    await act(async () => {
      await Promise.resolve()
    })
}

const renderSource = (target: null | PreacherPressTarget, ctx = createCtx()) =>
  renderHookWithProviders(
    ({ value }: { value: null | PreacherPressTarget }) => usePreacherPlaylistSource(value),
    { ctx, initialProps: { value: target } },
  )

const renderResolvedSource = async (target: PreacherPressTarget, ctx = createCtx()) => {
  const rendered = await renderSource(target, ctx)
  await flushAsync()
  return rendered
}

describe('usePreacherPlaylistSource', () => {
  beforeEach(async () => {
    jest.clearAllMocks()
    mockFindAll.mockReset()
    mockFindOne.mockReset()
    mockFindSermons.mockReset()
    mockReportError.mockReset()
    mockUsePreacherSermons.mockReset()
    await AsyncStorage.clear()
    mockFindAll.mockResolvedValue(buildAllResponse([buildPreacher({ name: ARTIST })]))
    mockFindOne.mockResolvedValue(buildPreacher({ name: ARTIST }))
    mockFindSermons.mockResolvedValue(buildSermonsPage([]))
    mockUsePreacherSermons.mockReturnValue(createState())
  })

  test('resolves a preacher uuid and loads its sermons through the paginated preacher endpoint', async () => {
    const preacher = buildPreacher({ name: PREACHER_NAME })
    const sermon = buildServerSermon('s1', preacher.name)
    mockFindOne.mockResolvedValue(preacher)
    mockFindSermons.mockResolvedValue(buildSermonsPage([sermon]))

    const { result } = await renderResolvedSource({ preacher: preacher.id })

    expect(mockFindOne).toHaveBeenCalledWith(preacher.id)
    expect(mockFindAll).not.toHaveBeenCalled()
    expect(mockFindSermons).toHaveBeenCalledTimes(1)
    expect(mockFindSermons).toHaveBeenCalledWith(preacher.id, { take: PREACHER_PAGE_SIZE })
    expect(mockUsePreacherSermons).toHaveBeenLastCalledWith('')
    expect(result.current.isLoading).toBe(false)
    expect(result.current.hasMore).toBe(false)
    expect(result.current.playlist).toMatchObject({ artwork: null, title: preacher.name })
    expect(result.current.playlist?.sermons.map(item => item.id)).toEqual(['s1'])
  })

  test('paginates the preacher uuid sermons with the next cursor', async () => {
    const preacher = buildPreacher({ name: PREACHER_NAME })
    const first = buildServerSermon('s1', preacher.name)
    const second = buildServerSermon('s2', preacher.name)
    mockFindOne.mockResolvedValue(preacher)
    mockFindSermons
      .mockResolvedValueOnce(buildSermonsPage([first], 'c1'))
      .mockResolvedValueOnce(buildSermonsPage([second]))

    const { result } = await renderResolvedSource({ preacher: preacher.id })

    expect(result.current.hasMore).toBe(true)
    expect(result.current.playlist?.sermons.map(sermon => sermon.id)).toEqual(['s1'])

    await act(async () => {
      await result.current.loadMore()
    })

    expect(mockFindSermons).toHaveBeenNthCalledWith(1, preacher.id, { take: PREACHER_PAGE_SIZE })
    expect(mockFindSermons).toHaveBeenNthCalledWith(2, preacher.id, {
      cursor: 'c1',
      take: PREACHER_PAGE_SIZE,
    })
    expect(result.current.hasMore).toBe(false)
    expect(result.current.playlist?.sermons.map(sermon => sermon.id)).toEqual(['s1', 's2'])
  })

  test('drops the late sermons response of the previous preacher uuid', async () => {
    const firstPreacher = buildPreacher({ name: PREACHER_NAME })
    const secondPreacher = buildPreacher({ name: 'Иван Иванов' })
    const firstPage = deferred<APITypes.AllSermonsResponse>()
    const secondSermon = buildServerSermon('s2', secondPreacher.name)
    mockFindOne.mockImplementation((id: string) =>
      Promise.resolve(id === firstPreacher.id ? firstPreacher : secondPreacher),
    )
    mockFindSermons.mockImplementation((id: string) => {
      if (id === firstPreacher.id) return firstPage.promise

      return Promise.resolve(buildSermonsPage([secondSermon]))
    })

    const { rerender, result } = await renderSource({ preacher: firstPreacher.id })
    await flushAsync()

    await rerender({ value: { preacher: secondPreacher.id } })
    await flushAsync()

    expect(result.current.playlist?.title).toBe(secondPreacher.name)
    expect(result.current.playlist?.sermons.map(sermon => sermon.id)).toEqual(['s2'])

    await act(async () => {
      firstPage.resolve(buildSermonsPage([buildServerSermon('s1', firstPreacher.name)]))
    })
    await flushAsync()

    expect(result.current.playlist?.title).toBe(secondPreacher.name)
    expect(result.current.playlist?.sermons.map(sermon => sermon.id)).toEqual(['s2'])
    expect(result.current.hasMore).toBe(false)
  })

  test('keeps the progressive loading state while the preacher uuid resolves', async () => {
    const preacher = buildPreacher({ name: PREACHER_NAME })
    const pending = deferred<APITypes.PreacherEntity>()
    mockFindOne.mockReturnValue(pending.promise)

    const { result } = await renderSource({ preacher: preacher.id })

    expect(result.current.isLoading).toBe(true)
    expect(result.current.playlist).toBeUndefined()
    expect(mockFindSermons).not.toHaveBeenCalled()

    await act(async () => {
      pending.resolve(preacher)
    })
    await flushAsync()

    expect(result.current.playlist?.title).toBe(preacher.name)
    expect(mockFindSermons).toHaveBeenCalledWith(preacher.id, { take: PREACHER_PAGE_SIZE })
  })

  test('reports a failed uuid resolution and returns no playlist', async () => {
    mockFindOne.mockRejectedValue(new Error('not found'))

    const { result } = await renderSource({ preacher: 'missing-preacher' })

    await waitFor(() => expect(result.current.isLoading).toBe(false))
    expect(result.current.playlist).toBeUndefined()
    expect(mockReportError).toHaveBeenCalled()
    expect(mockFindSermons).not.toHaveBeenCalled()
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
    expect(mockFindSermons).not.toHaveBeenCalled()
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
    expect(mockFindSermons).not.toHaveBeenCalled()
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

  test('renders a preacher uuid from the navigation handoff without findOne', async () => {
    const preacher = buildPreacher({ name: PREACHER_NAME })
    const ctx = createCtx()
    rememberPreacherHandoff(ctx, mapPreacherEntityToPreacherItem(preacher))

    const { result } = await renderSource({ preacher: preacher.id }, ctx)

    expect(mockFindOne).not.toHaveBeenCalled()
    expect(result.current.playlist?.title).toBe(PREACHER_NAME)
    await flushAsync()
    expect(mockFindOne).not.toHaveBeenCalled()
    expect(mockFindSermons).toHaveBeenCalledWith(preacher.id, { take: PREACHER_PAGE_SIZE })
  })

  test('resolves a handoff-less artist from the identity cache without searching', async () => {
    const cachedIdentity = { avatar: null, id: 'cached-preacher', name: ARTIST }
    await writeCachedPreacherIdentity(createCtx(), ARTIST.toLowerCase(), cachedIdentity)
    const ctx = createCtx()

    const { result } = await renderResolvedSource({ artist: ARTIST }, ctx)

    expect(mockFindAll).not.toHaveBeenCalled()
    expect(result.current.playlist?.title).toBe(ARTIST)
    expect(mockUsePreacherSermons).toHaveBeenLastCalledWith(ARTIST)
  })

  test('resolves an artist from the navigation handoff without searching', async () => {
    const ctx = createCtx()
    rememberPreacherHandoff(ctx, { avatar: null, id: 'handoff-preacher', name: ARTIST })

    const { result } = await renderSource({ artist: ARTIST }, ctx)
    await flushAsync()

    expect(mockFindAll).not.toHaveBeenCalled()
    expect(result.current.playlist?.title).toBe(ARTIST)
    expect(mockUsePreacherSermons).toHaveBeenLastCalledWith(ARTIST)
  })

  test('stores the resolved artist identity in the cache for the next open', async () => {
    const exact = buildPreacher({ name: ARTIST })
    mockFindAll.mockResolvedValue(buildAllResponse([exact]))
    const ctx = createCtx()

    await renderResolvedSource({ artist: ARTIST }, ctx)

    expect(mockFindAll).toHaveBeenCalledTimes(1)
    await waitFor(async () =>
      expect(await readCachedPreacherIdentity(ctx, ARTIST.toLowerCase())).toEqual(
        mapPreacherEntityToPreacherItem(exact),
      ),
    )
  })

  test('caches the uuid-resolved identity under the normalized name', async () => {
    const preacher = buildPreacher({ name: PREACHER_NAME })
    mockFindOne.mockResolvedValue(preacher)
    const ctx = createCtx()

    await renderSource({ preacher: preacher.id }, ctx)
    await flushAsync()

    await waitFor(async () =>
      expect(await readCachedPreacherIdentity(ctx, PREACHER_NAME.toLowerCase())).toEqual(
        mapPreacherEntityToPreacherItem(preacher),
      ),
    )
  })
})
