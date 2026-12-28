import AsyncStorage from '@react-native-async-storage/async-storage'
import { createCtx } from '@reatom/framework'
import { act } from '@testing-library/react-native'
import { readCachedPreacherSermons, writeCachedPreacherSermons } from 'entities/preacher'
import { type SermonData } from 'entities/sermon'
import { type APITypes } from 'shared/api'
import { sermonsMocks } from 'shared/api/generated'
import { renderHookWithProviders } from 'shared/mocks'
import { usePreacherSermonsById } from './usePreacherSermonsById'

const mockFindSermons = jest.fn()
const mockReportError = jest.fn()

jest.mock('shared/api', () => ({
  preachersApi: {
    getPreachers: () => ({
      preacherControllerFindSermons: (...args: unknown[]) => mockFindSermons(...args),
    }),
  },
}))

jest.mock('shared/model/error-dialog', () => ({
  reportError: (...args: unknown[]) => mockReportError(...args),
}))

const PREACHER_ID = 'preacher-1'
const SECOND_PREACHER_ID = 'preacher-2'
const ARTIST = 'Проповедник'
const PAGE_TEMPLATE = sermonsMocks.getSermonControllerFindAllResponseMock()
const SERMON_TEMPLATE = PAGE_TEMPLATE.sermons[0]

const buildServerSermon = (id: string, artist: string): APITypes.SermonEntity => ({
  ...SERMON_TEMPLATE,
  artist,
  id,
})

const buildPage = (
  sermons: APITypes.SermonEntity[],
  nextCursor: null | string = null,
): APITypes.AllSermonsResponse => ({ ...PAGE_TEMPLATE, nextCursor, sermons })

const SERMON = (id: string): SermonData => ({
  artist: ARTIST,
  artwork: null,
  id,
  title: `Проповедь ${id}`,
})

const buildSnapshot = (ids: string[], nextCursor: null | string = null) => ({
  nextCursor,
  sermons: ids.map(SERMON),
})

const deferred = <T,>() => {
  let resolve!: (value: T) => void
  const promise = new Promise<T>(res => {
    resolve = res
  })

  return { promise, resolve }
}

const flushAsync = async () => {
  for (let turn = 0; turn < 10; turn += 1)
    await act(async () => {
      await Promise.resolve()
    })
}

describe('usePreacherSermonsById cache', () => {
  beforeEach(async () => {
    jest.clearAllMocks()
    mockFindSermons.mockReset()
    mockReportError.mockReset()
    await AsyncStorage.clear()
    mockFindSermons.mockResolvedValue(buildPage([]))
  })

  test('renders a warm cached snapshot immediately and refreshes in the background', async () => {
    const ctx = createCtx()
    await writeCachedPreacherSermons(ctx, PREACHER_ID, buildSnapshot(['cached-1'], 'cursor-1'))
    const refresh = deferred<APITypes.AllSermonsResponse>()
    mockFindSermons.mockReturnValue(refresh.promise)

    const { result } = await renderHookWithProviders(() => usePreacherSermonsById(PREACHER_ID), {
      ctx,
    })

    expect(result.current.isLoading).toBe(false)
    expect(result.current.hasMore).toBe(true)
    expect(result.current.items.map(sermon => sermon.id)).toEqual(['cached-1'])
    expect(mockFindSermons).toHaveBeenCalledWith(PREACHER_ID, { take: 20 })

    await act(async () => {
      refresh.resolve(buildPage([buildServerSermon('fresh-1', ARTIST)], null))
    })
    await flushAsync()

    expect(result.current.items.map(sermon => sermon.id)).toEqual(['fresh-1'])
    expect(result.current.hasMore).toBe(false)
    const cached = await readCachedPreacherSermons(ctx, PREACHER_ID)
    expect(cached?.nextCursor).toBeNull()
    expect(cached?.sermons.map(sermon => sermon.id)).toEqual(['fresh-1'])
  })

  test('reads a cold persisted snapshot and shows it while the refresh is pending', async () => {
    const writerCtx = createCtx()
    await writeCachedPreacherSermons(writerCtx, PREACHER_ID, buildSnapshot(['disk-1'], 'cursor-1'))
    const refresh = deferred<APITypes.AllSermonsResponse>()
    mockFindSermons.mockReturnValue(refresh.promise)
    const ctx = createCtx()

    const { result } = await renderHookWithProviders(() => usePreacherSermonsById(PREACHER_ID), {
      ctx,
    })
    await flushAsync()

    expect(result.current.isLoading).toBe(false)
    expect(result.current.items.map(sermon => sermon.id)).toEqual(['disk-1'])
    expect(result.current.hasMore).toBe(true)
    expect(mockFindSermons).toHaveBeenCalledTimes(1)
  })

  test('extends the persisted cache when loadMore loads the next page', async () => {
    const ctx = createCtx()
    await writeCachedPreacherSermons(ctx, PREACHER_ID, buildSnapshot(['cached-1'], 'cursor-1'))
    const refresh = deferred<APITypes.AllSermonsResponse>()
    mockFindSermons.mockImplementation((_id: string, params?: { cursor?: string }) =>
      params?.cursor === 'cursor-1'
        ? Promise.resolve(buildPage([buildServerSermon('next-1', ARTIST)], null))
        : refresh.promise,
    )

    const { result } = await renderHookWithProviders(() => usePreacherSermonsById(PREACHER_ID), {
      ctx,
    })
    await flushAsync()

    await act(async () => {
      await result.current.loadMore()
    })
    await flushAsync()

    expect(result.current.items.map(sermon => sermon.id)).toEqual(['cached-1', 'next-1'])
    const cached = await readCachedPreacherSermons(ctx, PREACHER_ID)
    expect(cached?.nextCursor).toBeNull()
    expect(cached?.sermons.map(sermon => sermon.id)).toEqual(['cached-1', 'next-1'])
  })

  test('keeps cached sermons when the background refresh fails', async () => {
    const ctx = createCtx()
    await writeCachedPreacherSermons(ctx, PREACHER_ID, buildSnapshot(['cached-1']))
    mockFindSermons.mockRejectedValue(new Error('network'))

    const { result } = await renderHookWithProviders(() => usePreacherSermonsById(PREACHER_ID), {
      ctx,
    })
    await flushAsync()

    expect(result.current.isLoading).toBe(false)
    expect(result.current.items.map(sermon => sermon.id)).toEqual(['cached-1'])
    expect(mockReportError).toHaveBeenCalled()
  })

  test('drops the late cache read of a previous preacher after switching', async () => {
    const writerCtx = createCtx()
    await writeCachedPreacherSermons(writerCtx, PREACHER_ID, buildSnapshot(['first-cached'], null))
    const secondRefresh = deferred<APITypes.AllSermonsResponse>()
    mockFindSermons.mockImplementation((id: string) =>
      id === SECOND_PREACHER_ID
        ? secondRefresh.promise
        : Promise.resolve(buildPage([buildServerSermon('first-net', ARTIST)], null)),
    )
    const ctx = createCtx()

    const { rerender, result } = await renderHookWithProviders(
      ({ id }: { id: string }) => usePreacherSermonsById(id),
      { ctx, initialProps: { id: PREACHER_ID } },
    )
    await rerender({ id: SECOND_PREACHER_ID })
    await flushAsync()

    expect(result.current.items).toEqual([])

    await act(async () => {
      secondRefresh.resolve(buildPage([buildServerSermon('second-net', ARTIST)], null))
    })
    await flushAsync()

    expect(result.current.items.map(sermon => sermon.id)).toEqual(['second-net'])
  })
})
