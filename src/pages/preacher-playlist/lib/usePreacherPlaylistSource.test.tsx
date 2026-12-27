import { type SermonData } from 'entities/sermon'
import { renderHookWithProviders } from 'shared/mocks'
import { usePreacherPlaylistSource } from './usePreacherPlaylistSource'

const mockUsePreacherSermons = jest.fn()

jest.mock('../../preacher/lib/usePreacherSermons', () => ({
  usePreacherSermons: (...args: unknown[]) => mockUsePreacherSermons(...args),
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

const renderSource = (artist: string) =>
  renderHookWithProviders(({ value }: { value: string }) => usePreacherPlaylistSource(value), {
    initialProps: { value: artist },
  })

describe('usePreacherPlaylistSource', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  test('assembles the virtual playlist with the full name and brand fallback artwork', async () => {
    const items = [buildSermon('s1'), buildSermon('s2')]
    mockUsePreacherSermons.mockReturnValue(createState({ items }))

    const { result } = await renderSource(ARTIST)

    expect(mockUsePreacherSermons).toHaveBeenCalledWith(ARTIST)
    expect(result.current.isLoading).toBe(false)
    expect(result.current.playlist).toMatchObject({
      artwork: null,
      sermons: items,
      title: ARTIST,
    })
    expect(result.current.playlist?.id).toBeTruthy()
  })

  test('is loading while the sermon source reports a pending page', async () => {
    mockUsePreacherSermons.mockReturnValue(createState({ isLoading: true }))

    const { result } = await renderSource(ARTIST)

    expect(result.current.isLoading).toBe(true)
  })

  test('renders the first page while the remaining pages are still pending', async () => {
    const loadMore = jest.fn<Promise<void>, []>()
    mockUsePreacherSermons.mockReturnValue(
      createState({ hasMore: true, items: [buildSermon('s1')], loadMore }),
    )

    const { result } = await renderSource(ARTIST)

    expect(loadMore).toHaveBeenCalledTimes(1)
    expect(result.current.isLoading).toBe(false)
    expect(result.current.playlist?.sermons.map(sermon => sermon.id)).toEqual(['s1'])
  })

  test('merges drained pages into the playlist without blocking the rendered rows', async () => {
    const loadMore = jest.fn<Promise<void>, []>()
    mockUsePreacherSermons.mockReturnValue(
      createState({ hasMore: true, items: [buildSermon('s1')], loadMore }),
    )

    const { rerender, result } = await renderSource(ARTIST)
    expect(result.current.isLoading).toBe(false)

    mockUsePreacherSermons.mockReturnValue(
      createState({ hasMore: false, items: [buildSermon('s1'), buildSermon('s2')] }),
    )
    await rerender({ value: ARTIST })

    expect(result.current.isLoading).toBe(false)
    expect(result.current.playlist?.sermons.map(sermon => sermon.id)).toEqual(['s1', 's2'])
  })

  test('reports a background page load separately from the first-page loading', async () => {
    mockUsePreacherSermons.mockReturnValue(
      createState({ hasMore: true, isLoadingMore: true, items: [buildSermon('s1')] }),
    )

    const { result } = await renderSource(ARTIST)

    expect(result.current.isLoading).toBe(false)
    expect(result.current.isLoadingMore).toBe(true)
    expect(result.current.playlist?.sermons.map(sermon => sermon.id)).toEqual(['s1'])
  })

  test('waits instead of starting another page while one is in flight or failed', async () => {
    const loadMore = jest.fn<Promise<void>, []>()
    mockUsePreacherSermons.mockReturnValue(
      createState({ hasMore: true, isLoadingMore: true, loadMore }),
    )
    await renderSource(ARTIST)
    expect(loadMore).not.toHaveBeenCalled()

    mockUsePreacherSermons.mockReturnValue(
      createState({ hasMore: true, loadMore, loadMoreFailed: true }),
    )
    await renderSource(ARTIST)
    expect(loadMore).not.toHaveBeenCalled()
  })

  test('returns no playlist for a blank artist', async () => {
    mockUsePreacherSermons.mockReturnValue(createState())

    const { result } = await renderSource('')

    expect(mockUsePreacherSermons).toHaveBeenCalledWith('')
    expect(result.current.playlist).toBeUndefined()
    expect(result.current.isLoading).toBe(false)
  })
})
