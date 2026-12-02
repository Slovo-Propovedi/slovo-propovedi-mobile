import { fireEvent, screen } from '@testing-library/react-native'
import { StyleSheet } from 'react-native'
import { type SermonData } from 'entities/sermon'
import { renderWithProviders } from 'shared/mocks'
import { useBarCollapseOnScroll } from 'shared/ui/layout'
import { type PagedSearch } from '../lib/pagedGroup'
import { SearchResultsList } from './SearchResultsList'

jest.mock('features/sermon-search', () => {
  const { Text, View } = jest.requireActual('react-native')

  return {
    SearchPlaylistRow: ({ rowGutter }: { rowGutter?: number }) => (
      <Text>{`playlist:${rowGutter}`}</Text>
    ),
    SearchPreacherRow: ({ rowGutter }: { rowGutter?: number }) => (
      <Text>{`preacher:${rowGutter}`}</Text>
    ),
    SearchResultsRow: ({
      rowGutter,
      sermon,
    }: {
      rowGutter?: number
      sermon: { title: string }
    }) => <Text>{`${sermon.title}:${rowGutter}`}</Text>,
    SearchRowSeparator: ({ rowGutter }: { rowGutter?: number }) => (
      <View accessibilityLabel={`separator-${rowGutter}`} />
    ),
  }
})

jest.mock('features/sermon-search/@x/suspension', () => ({
  useIsBarCollapseSuspended: jest.fn(() => false),
}))

jest.mock('entities/listening-history', () => ({
  useHistoryProgressMap: jest.fn(() => new Map()),
  useHistorySermonIds: jest.fn(() => new Set()),
}))

jest.mock('shared/ui/layout', () => ({
  useBarCollapseOnScroll: jest.fn(),
  useScreenChromePadding: jest.fn(() => ({ bottomChromeSpaceStyle: {} })),
}))

const mockUseBarCollapseOnScroll = useBarCollapseOnScroll as jest.MockedFunction<
  typeof useBarCollapseOnScroll
>

jest.mock('entities/track-list', () => {
  const { View } = jest.requireActual('react-native')

  const TracksListItem = () => null
  TracksListItem.Skeleton = () => <View testID='tracks-list-item-skeleton' />
  const TracksListSkeleton = () => <View testID='tracks-list-skeleton' />

  return { TracksListItem, TracksListSkeleton }
})

const SERMON: SermonData = {
  artist: 'Иван',
  artwork: null,
  audioUrl: 'https://example.com/sermon.mp3',
  id: 'sermon-1',
  title: 'Проповедь о вере',
}

const SECOND_SERMON: SermonData = {
  ...SERMON,
  id: 'sermon-2',
  title: 'Проповедь о любви',
}

const PLAYLIST = {
  artwork: null,
  description: 'Описание',
  id: 'playlist-1',
  sermons: [],
  title: 'Плейлист веры',
}

const PREACHER = 'Иван'

const createGroup = <T,>(items: T[], isLoading = false) => ({
  hasMore: false,
  isLoading,
  isLoadingMore: false,
  items,
  loadMore: jest.fn(),
})

const createPaged = (overrides: Partial<PagedSearch> = {}): PagedSearch => ({
  playlists: createGroup([]),
  preachers: createGroup([]),
  sermons: createGroup([]),
  ...overrides,
})

const renderList = (
  paged: PagedSearch = createPaged(),
  options: { group?: 'playlists' | 'preachers' | 'sermons'; rowGutter?: number } = {},
) =>
  renderWithProviders(
    <SearchResultsList
      query='вера'
      paged={paged}
      onSermonPress={jest.fn()}
      onPlaylistPress={jest.fn()}
      onPreacherPress={jest.fn()}
      rowGutter={options.rowGutter}
      group={options.group ?? 'sermons'}
      onRemoveFromSearchHistory={jest.fn()}
    />,
  )

const getListContentStyle = () => {
  const list = screen.root?.queryAll(
    instance => Array.isArray(instance.props.contentContainerStyle) && instance.props.data != null,
  )[0]

  return StyleSheet.flatten(list?.props.contentContainerStyle)
}

describe('<SearchResultsList>', () => {
  let mockOnScroll: jest.Mock
  let mockOnContentSizeChange: jest.Mock

  beforeEach(() => {
    mockOnScroll = jest.fn()
    mockOnContentSizeChange = jest.fn()
    mockUseBarCollapseOnScroll.mockReturnValue({
      onContentSizeChange: mockOnContentSizeChange,
      onScroll: mockOnScroll,
    })
  })

  test('reports content-size changes so pagination does not read as a scroll', async () => {
    await renderList(createPaged({ sermons: createGroup([SERMON]) }))

    const scrollView = screen.root?.queryAll(i => i.type === 'RCTScrollView', {
      includeSelf: true,
    })[0]

    await fireEvent.scroll(scrollView as never, {
      nativeEvent: { contentOffset: { x: 0, y: 120 }, contentSize: { height: 900, width: 300 } },
    })
    await fireEvent(scrollView as never, 'contentSizeChange', {
      nativeEvent: { contentSize: { height: 900, width: 300 } },
    })

    expect(mockOnScroll).toHaveBeenCalledTimes(1)
    expect(mockOnContentSizeChange).toHaveBeenCalledTimes(1)
  })

  test('leaves the horizontal padding to the rows and rules a top hairline', async () => {
    await renderList(createPaged({ sermons: createGroup([SERMON]) }))

    const style = getListContentStyle()

    expect(style?.paddingHorizontal).toBeUndefined()
    expect(style?.borderTopWidth).toBe(StyleSheet.hairlineWidth)
    expect(style?.borderTopColor).toBeDefined()
  })

  test('keeps the skeleton unpadded so its rows carry the same margin', async () => {
    await renderList(createPaged({ sermons: createGroup([], true) }))

    // Rows self-margin to the 24dp gutter; an extra inner pad would shift them.
    expect(
      StyleSheet.flatten(screen.getByTestId('search-results-skeleton').props.style)
        ?.paddingHorizontal,
    ).toBeUndefined()
  })

  test('forwards the wide gutter to sermon rows and separators', async () => {
    await renderList(createPaged({ sermons: createGroup([SERMON, SECOND_SERMON]) }), {
      rowGutter: 24,
    })

    expect(screen.getByText(`${SERMON.title}:24`)).toBeTruthy()
    expect(screen.getByText(`${SECOND_SERMON.title}:24`)).toBeTruthy()
    expect(screen.getByLabelText('separator-24')).toBeTruthy()
  })

  test('forwards the compact gutter to sermon rows and separators', async () => {
    await renderList(createPaged({ sermons: createGroup([SERMON, SECOND_SERMON]) }), {
      rowGutter: 12,
    })

    expect(screen.getByText(`${SERMON.title}:12`)).toBeTruthy()
    expect(screen.getByText(`${SECOND_SERMON.title}:12`)).toBeTruthy()
    expect(screen.getByLabelText('separator-12')).toBeTruthy()
  })

  test('forwards the gutter to playlist rows', async () => {
    await renderList(createPaged({ playlists: createGroup([PLAYLIST]) }), {
      group: 'playlists',
      rowGutter: 24,
    })

    expect(screen.getByText('playlist:24')).toBeTruthy()
  })

  test('forwards the gutter to preacher rows', async () => {
    await renderList(createPaged({ preachers: createGroup([PREACHER]) }), {
      group: 'preachers',
      rowGutter: 24,
    })

    expect(screen.getByText('preacher:24')).toBeTruthy()
  })
})
