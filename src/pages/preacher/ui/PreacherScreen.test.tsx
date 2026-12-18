import { act, fireEvent, screen } from '@testing-library/react-native'
import { Platform, StyleSheet } from 'react-native'
import { mapSermonEntityToSermonData } from 'entities/sermon'
import { sermonsMocks } from 'shared/api/generated'
import { renderWithProviders } from 'shared/mocks'
import { useBarCollapseOnScroll } from 'shared/ui/layout'
import { usePreacherSermons } from '../lib/usePreacherSermons'
import { PreacherScreen } from './PreacherScreen'

jest.mock('shared/ui/inset-sync', () => {
  const actual = jest.requireActual('shared/ui/inset-sync')
  const { Text } = jest.requireActual('react-native')

  return {
    ...actual,
    InsetSyncView: ({ children, edges }: { children: React.ReactNode; edges?: string[] }) => (
      <>
        <Text>{`INSET_EDGES:${(edges ?? []).join('|')}`}</Text>
        {children}
      </>
    ),
  }
})

const mockUsePreacherSermons = usePreacherSermons as jest.MockedFunction<typeof usePreacherSermons>
const mockSetHeaderTitle = jest.fn()
const mockUseScreenTransitionTracking = jest.fn()
const mockPathname = '/listen/preacher'
const mockParams: { artist?: string } = {}

jest.mock('expo-router', () => ({
  useLocalSearchParams: () => mockParams,
  usePathname: () => mockPathname,
}))

jest.mock('shared/routing/useHeaderTitle', () => ({
  useHeaderTitle: () => mockSetHeaderTitle,
}))

jest.mock('shared/routing', () => ({
  ...jest.requireActual('shared/routing'),
  useScreenTransitionTracking: () => mockUseScreenTransitionTracking(),
}))

jest.mock('../lib/usePreacherSermons', () => ({
  usePreacherSermons: jest.fn(),
}))

jest.mock('entities/player', () => ({
  usePlayNewSermon: jest.fn(),
}))

jest.mock('entities/offline-cache', () => ({
  useTrackItemCache: jest.fn(() => ({
    isCached: false,
    isCacheDisabled: false,
    isDownloading: false,
    isQueued: false,
    isSermonCachingEnabled: true,
    progressValue: -1,
    toggleCache: jest.fn(),
    visualState: 'cloud',
  })),
}))

jest.mock('entities/track-list', () => {
  const { Text, View } = jest.requireActual('react-native')
  const actual = jest.requireActual('entities/track-list')

  const TracksListItem = (props: { onPress: () => void; title: string }) => (
    <Text onPress={props.onPress}>{props.title}</Text>
  )
  TracksListItem.Skeleton = () => <View testID='tracks-list-item-skeleton' />
  const TracksListSkeleton = () => <View testID='tracks-list-skeleton' />

  return {
    getTextColumnLeftOffset: actual.getTextColumnLeftOffset,
    ROW_HORIZONTAL_MARGIN: actual.ROW_HORIZONTAL_MARGIN,
    TRACK_LIST_ITEM_SIZES: actual.TRACK_LIST_ITEM_SIZES,
    TracksListItem,
    TracksListSkeleton,
  }
})

jest.mock('entities/listening-history', () => ({
  buildHistoryMenuActions: jest.fn(() => []),
}))

jest.mock('shared/ui/layout/lib/useBarCollapseOnScroll', () => ({
  useBarCollapseOnScroll: jest.fn(),
}))

jest.mock('features/sermon-search/@x/suspension', () => ({
  useIsBarCollapseSuspended: jest.fn(() => false),
}))

const mockUseBarCollapseOnScroll = useBarCollapseOnScroll as jest.MockedFunction<
  typeof useBarCollapseOnScroll
>

const ARTIST = 'Иван Иванов'
const EMPTY_MESSAGE = 'Проповедей пока нет'
const INVALID_ARTIST_MESSAGE = 'Проповедник не найден'
const LOAD_MORE_LABEL = 'Загрузить ещё'
const RETRY_LABEL = 'Повторить загрузку'

const buildSermon = (id: string) =>
  mapSermonEntityToSermonData(sermonsMocks.getSermonControllerFindOneResponseMock({ id }))

const createState = (
  overrides: Partial<Omit<ReturnType<typeof usePreacherSermons>, 'loadMore'>> = {},
): {
  loadMore: jest.Mock<Promise<void>, []>
} & Omit<ReturnType<typeof usePreacherSermons>, 'loadMore'> => ({
  hasMore: false,
  isLoading: false,
  isLoadingMore: false,
  items: [],
  loadMore: jest.fn<Promise<void>, []>(),
  loadMoreFailed: false,
  ...overrides,
})

const renderScreen = () => renderWithProviders(<PreacherScreen />)

const getList = () =>
  screen.root?.queryAll(
    instance =>
      instance.props.onEndReached !== undefined && instance.props.onEndReachedThreshold === 0.4,
  )[0]

describe('<PreacherScreen>', () => {
  let mockOnScroll: jest.Mock
  let mockOnContentSizeChange: jest.Mock

  beforeEach(() => {
    jest.clearAllMocks()
    mockParams.artist = ARTIST
    mockOnScroll = jest.fn()
    mockOnContentSizeChange = jest.fn()
    mockUseBarCollapseOnScroll.mockReturnValue({
      onContentSizeChange: mockOnContentSizeChange,
      onScroll: mockOnScroll,
    })
  })

  test('keeps the list scroll host out of the web tab order and free of a UA outline', async () => {
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    try {
      mockUsePreacherSermons.mockReturnValue(createState({ items: [buildSermon('s1')] }))
      await renderScreen()
      const list = getList()

      expect(list?.props.tabIndex).toBe(-1)
      expect(StyleSheet.flatten(list?.props.style)).toMatchObject({ outlineStyle: 'none' })
    } finally {
      restorePlatform.restore()
    }
  })

  test('drives the bar collapse from the sermons list scroll', async () => {
    mockUsePreacherSermons.mockReturnValue(createState({ items: [buildSermon('s1')] }))

    await renderScreen()

    const scrollView = screen.root?.queryAll(i => i.type === 'RCTScrollView', {
      includeSelf: true,
    })[0]

    await fireEvent.scroll(scrollView as never, {
      nativeEvent: { contentOffset: { x: 0, y: 120 }, contentSize: { height: 900, width: 300 } },
    })
    await fireEvent(scrollView as never, 'contentSizeChange', {
      nativeEvent: { contentSize: { height: 900, width: 300 } },
    })

    expect(mockUseBarCollapseOnScroll).toHaveBeenCalledWith({ isSuspended: false })
    expect(mockOnScroll).toHaveBeenCalledTimes(1)
    expect(mockOnContentSizeChange).toHaveBeenCalledTimes(1)
    expect(scrollView?.props.tabIndex).toBeUndefined()
    expect(StyleSheet.flatten(scrollView?.props.style)?.outlineStyle).toBeUndefined()
  })

  test('renders the preacher sermons and sets the header title', async () => {
    const items = [buildSermon('s1'), buildSermon('s2')]
    mockUsePreacherSermons.mockReturnValue(createState({ items }))

    await renderScreen()

    expect(screen.getByText('INSET_EDGES:left|right')).toBeTruthy()
    expect(screen.getByText(items[0].title)).toBeTruthy()
    expect(screen.getByText(items[1].title)).toBeTruthy()
    expect(mockUsePreacherSermons).toHaveBeenCalledWith(ARTIST)
    expect(mockSetHeaderTitle).toHaveBeenCalledWith(ARTIST)
    expect(mockUseScreenTransitionTracking).toHaveBeenCalledTimes(1)
  })

  test('rules a full-bleed hairline above the first sermon row', async () => {
    mockUsePreacherSermons.mockReturnValue(createState({ items: [buildSermon('s1')] }))

    await renderScreen()

    const contentStyle = StyleSheet.flatten(getList()?.props.contentContainerStyle)
    expect(contentStyle?.borderTopWidth).toBe(StyleSheet.hairlineWidth)
    expect(contentStyle?.borderTopColor).toBeDefined()
  })

  test('loads the next page when the list end is reached', async () => {
    const state = createState({ hasMore: true, items: [buildSermon('s1')] })
    mockUsePreacherSermons.mockReturnValue(state)

    await renderScreen()

    await act(async () => {
      getList()?.props.onEndReached()
    })

    expect(state.loadMore).toHaveBeenCalledTimes(1)
  })

  test('shows a footer spinner while the next page is loading', async () => {
    mockUsePreacherSermons.mockReturnValue(
      createState({ hasMore: true, isLoadingMore: true, items: [buildSermon('s1')] }),
    )

    const { container } = await renderScreen()

    expect(container.queryAll(node => node.type === 'ActivityIndicator')).toHaveLength(1)
  })

  test('retries a failed next page', async () => {
    const state = createState({ hasMore: true, loadMoreFailed: true })
    mockUsePreacherSermons.mockReturnValue(state)

    await renderScreen()
    await act(async () => {
      fireEvent.press(screen.getByText(RETRY_LABEL))
    })

    expect(state.loadMore).toHaveBeenCalledTimes(1)
  })

  test('offers a manual load more when an exhausted run has no rows yet', async () => {
    const nextPageSermon = buildSermon('next-page')
    const state = createState({ hasMore: true })
    state.loadMore.mockImplementation(async () => {
      mockUsePreacherSermons.mockReturnValue(
        createState({ hasMore: true, items: [nextPageSermon] }),
      )
    })
    mockUsePreacherSermons.mockReturnValue(state)

    const { getByText, queryByText, rerender } = await renderScreen()

    // An empty list cannot scroll, so onEndReached would never reach pages 11+.
    expect(queryByText(EMPTY_MESSAGE)).toBeNull()
    expect(getByText(LOAD_MORE_LABEL)).toBeTruthy()

    await act(async () => {
      fireEvent.press(getByText(LOAD_MORE_LABEL))
    })
    expect(state.loadMore).toHaveBeenCalledTimes(1)

    await act(async () => {
      rerender(<PreacherScreen />)
    })
    expect(getByText(nextPageSermon.title)).toBeTruthy()
  })

  test('shows the empty state when the preacher has no sermons', async () => {
    mockUsePreacherSermons.mockReturnValue(createState())

    await renderScreen()

    expect(screen.getByText(EMPTY_MESSAGE)).toBeTruthy()
  })

  test('shows the invalid preacher state without fetching for a missing artist', async () => {
    mockParams.artist = undefined
    mockUsePreacherSermons.mockReturnValue(createState())

    await renderScreen()

    expect(screen.getByText(INVALID_ARTIST_MESSAGE)).toBeTruthy()
    expect(mockUsePreacherSermons).toHaveBeenCalledWith('')
    expect(mockSetHeaderTitle).not.toHaveBeenCalled()
  })
})
