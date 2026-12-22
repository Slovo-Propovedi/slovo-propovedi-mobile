import { act, fireEvent, screen } from '@testing-library/react-native'
import { type ReactElement } from 'react'
import { Platform, StyleSheet } from 'react-native'
import { isPlayerExpandedAtom } from 'entities/player/@x/sheet'
import { type SermonData } from 'entities/sermon'
import { isKeyboardFocusAtom } from 'shared/lib/focus-visibility/isKeyboardFocus'
import { type ListFocusGate } from 'shared/lib/list-navigation'
import { createKeyDownEvent } from 'shared/lib/testing'
import { getSharedTestCtx, renderWithProviders } from 'shared/mocks'
import { useBarCollapseOnScroll } from 'shared/ui/layout'
import { type PagedSearch } from '../lib/pagedGroup'
import { SearchResultsList } from './SearchResultsList'

interface MockSermonRowProps {
  favoriteButtonWrapper?: (button: ReactElement) => ReactElement
  listFocus?: ListFocusGate
  onRemoveFromSearchHistory?: () => void
  rowGutter?: number
  sermon: { id: string; title: string }
}

const mockRowRemovers: Array<{ handler?: () => void; id: string }> = []
const mockRowFocus = new Map<string, ListFocusGate | undefined>()
const mockRowFavoriteWrappers = new Map<
  string,
  ((button: ReactElement) => ReactElement) | undefined
>()

jest.mock('expo-router', () => ({
  useIsFocused: () => true,
}))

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
      favoriteButtonWrapper,
      listFocus,
      onRemoveFromSearchHistory,
      rowGutter,
      sermon,
    }: MockSermonRowProps) => {
      mockRowRemovers.push({ handler: onRemoveFromSearchHistory, id: sermon.id })
      mockRowFocus.set(sermon.id, listFocus)
      mockRowFavoriteWrappers.set(sermon.id, favoriteButtonWrapper)

      return <Text>{`${sermon.title}:${rowGutter}`}</Text>
    },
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
  options: {
    group?: 'playlists' | 'preachers' | 'sermons'
    rowGutter?: number
    wrapFavoriteButton?: (button: ReactElement) => ReactElement
  } = {},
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
      wrapFavoriteButton={options.wrapFavoriteButton}
    />,
  )

const getListContentStyle = () => {
  const list = screen.root?.queryAll(
    instance => Array.isArray(instance.props.contentContainerStyle) && instance.props.data != null,
  )[0]

  return StyleSheet.flatten(list?.props.contentContainerStyle)
}

const getRowRemovers = () =>
  new Map(mockRowRemovers.map(({ handler, id }) => [id, handler] as const))

const forEachPlatform = async (
  platform: 'android' | 'web',
  isTV: boolean,
  run: () => Promise<void>,
) => {
  const restorePlatform = jest.replaceProperty(Platform, 'OS', platform)
  const restoreIsTV = jest.spyOn(Platform, 'isTV', 'get').mockReturnValue(isTV)
  try {
    await run()
  } finally {
    restoreIsTV.mockRestore()
    restorePlatform.restore()
  }
}

describe('<SearchResultsList>', () => {
  let mockOnScroll: jest.Mock
  let mockOnContentSizeChange: jest.Mock

  beforeEach(() => {
    mockRowFocus.clear()
    mockRowFavoriteWrappers.clear()
    mockOnScroll = jest.fn()
    mockOnContentSizeChange = jest.fn()
    mockUseBarCollapseOnScroll.mockReturnValue({
      onContentSizeChange: mockOnContentSizeChange,
      onScroll: mockOnScroll,
    })
  })

  test('wraps only the first sermon row favorite heart', async () => {
    const wrapFavoriteButton = jest.fn((button: ReactElement) => button)
    await renderList(createPaged({ sermons: createGroup([SERMON, SECOND_SERMON]) }), {
      wrapFavoriteButton,
    })

    expect(mockRowFavoriteWrappers.get(SERMON.id)).toBe(wrapFavoriteButton)
    expect(mockRowFavoriteWrappers.get(SECOND_SERMON.id)).toBeUndefined()
  })

  test('roves sermon rows through the shared focus gate on web', async () => {
    await forEachPlatform('web', false, async () => {
      await renderList(createPaged({ sermons: createGroup([SERMON, SECOND_SERMON]) }))

      expect(mockRowFocus.get(SERMON.id)?.tabIndex).toBe(0)
      expect(mockRowFocus.get(SECOND_SERMON.id)?.tabIndex).toBe(-1)
      const gate = screen.root?.queryAll(node => typeof node.props.onKeyDown === 'function')[0]
      expect(gate).toBeTruthy()
    })
  })

  test('shows the search hint chip while the results list is entered and hides on pointer input', async () => {
    await forEachPlatform('web', false, async () => {
      isKeyboardFocusAtom(getSharedTestCtx(), true)
      await renderList(createPaged({ sermons: createGroup([SERMON, SECOND_SERMON]) }))

      await act(async () => {
        mockRowFocus.get(SERMON.id)?.onFocus?.()
      })

      expect(screen.getByText('Tab')).toBeTruthy()
      expect(screen.getByText('к плееру')).toBeTruthy()
      expect(screen.getByText('↑/↓')).toBeTruthy()
      expect(screen.getByText('по результатам')).toBeTruthy()

      await act(async () => {
        isKeyboardFocusAtom(getSharedTestCtx(), false)
      })

      expect(screen.queryByText('к плееру')).toBeNull()
      expect(screen.queryByText('по результатам')).toBeNull()
    })
  })

  test('hides the search hint chip while the fullscreen player covers the page and restores it on collapse', async () => {
    await forEachPlatform('web', false, async () => {
      isKeyboardFocusAtom(getSharedTestCtx(), true)
      isPlayerExpandedAtom(getSharedTestCtx(), false)
      await renderList(createPaged({ sermons: createGroup([SERMON, SECOND_SERMON]) }))

      await act(async () => {
        mockRowFocus.get(SERMON.id)?.onFocus?.()
      })

      expect(screen.getByText('по результатам')).toBeTruthy()

      await act(async () => {
        isPlayerExpandedAtom(getSharedTestCtx(), true)
      })

      expect(screen.queryByText('по результатам')).toBeNull()
      expect(screen.queryByText('к плееру')).toBeNull()

      await act(async () => {
        isPlayerExpandedAtom(getSharedTestCtx(), false)
      })

      expect(screen.getByText('по результатам')).toBeTruthy()
    })
  })

  test('gates the results list for D-pad entry on TV and releases rows after OK', async () => {
    await forEachPlatform('android', true, async () => {
      const { container } = await renderList(
        createPaged({ sermons: createGroup([SERMON, SECOND_SERMON]) }),
      )
      const gate = container.queryAll(
        node => node.props.focusable === true && typeof node.props.onFocus === 'function',
      )[0]
      expect(gate).toBeTruthy()
      expect(mockRowFocus.get(SERMON.id)?.native?.focusable).toBe(false)

      await fireEvent(gate, 'pressIn')
      await fireEvent(gate, 'pressOut')

      expect(mockRowFocus.get(SERMON.id)?.native?.focusable).toBe(true)
      expect(mockRowFocus.get(SECOND_SERMON.id)?.native?.focusable).toBe(true)
    })
  })

  test('keeps every result list scroll host out of the web tab order and free of a UA outline', async () => {
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    try {
      await renderWithProviders(
        <>
          <SearchResultsList
            query='вера'
            group='sermons'
            onSermonPress={jest.fn()}
            onPlaylistPress={jest.fn()}
            onPreacherPress={jest.fn()}
            onRemoveFromSearchHistory={jest.fn()}
            paged={createPaged({ sermons: createGroup([SERMON]) })}
          />
          <SearchResultsList
            query='вера'
            group='playlists'
            onSermonPress={jest.fn()}
            onPlaylistPress={jest.fn()}
            onPreacherPress={jest.fn()}
            onRemoveFromSearchHistory={jest.fn()}
            paged={createPaged({ playlists: createGroup([PLAYLIST]) })}
          />
          <SearchResultsList
            query='вера'
            group='preachers'
            onSermonPress={jest.fn()}
            onPlaylistPress={jest.fn()}
            onPreacherPress={jest.fn()}
            onRemoveFromSearchHistory={jest.fn()}
            paged={createPaged({ preachers: createGroup([PREACHER]) })}
          />
        </>,
      )
      const lists =
        screen.root?.queryAll(
          node => Array.isArray(node.props.contentContainerStyle) && node.props.data != null,
        ) ?? []
      expect(lists).toHaveLength(3)
      for (const list of lists) {
        expect(list.props.tabIndex).toBe(-1)
        expect(StyleSheet.flatten(list.props.style)).toMatchObject({ outlineStyle: 'none' })
      }
    } finally {
      restorePlatform.restore()
    }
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

  test('keeps each row remove-from-history handler stable across unrelated renders', async () => {
    const paged = createPaged({ sermons: createGroup([SERMON, SECOND_SERMON]) })
    const onRemoveFromSearchHistory = jest.fn()
    const element = (rowGutter: number) => (
      <SearchResultsList
        query='вера'
        paged={paged}
        group='sermons'
        rowGutter={rowGutter}
        onSermonPress={jest.fn()}
        onPlaylistPress={jest.fn()}
        onPreacherPress={jest.fn()}
        onRemoveFromSearchHistory={onRemoveFromSearchHistory}
      />
    )

    const { rerender } = await renderWithProviders(element(12))
    const firstRemovers = getRowRemovers()

    mockRowRemovers.length = 0
    await rerender(element(24))
    const secondRemovers = getRowRemovers()

    expect(secondRemovers.get(SERMON.id)).toBe(firstRemovers.get(SERMON.id))
    expect(secondRemovers.get(SECOND_SERMON.id)).toBe(firstRemovers.get(SECOND_SERMON.id))
  })

  test('keeps the entered TV gate when load-more grows the results', async () => {
    await forEachPlatform('android', true, async () => {
      const listElement = (paged: PagedSearch) => (
        <SearchResultsList
          query='вера'
          paged={paged}
          group='sermons'
          onSermonPress={jest.fn()}
          onPlaylistPress={jest.fn()}
          onPreacherPress={jest.fn()}
          onRemoveFromSearchHistory={jest.fn()}
        />
      )
      const { container, rerender } = await renderWithProviders(
        listElement(createPaged({ sermons: createGroup([SERMON]) })),
      )
      const gate = container.queryAll(
        node => node.props.focusable === true && typeof node.props.onFocus === 'function',
      )[0]
      await fireEvent(gate, 'pressIn')
      await fireEvent(gate, 'pressOut')
      expect(mockRowFocus.get(SERMON.id)?.native?.focusable).toBe(true)

      await rerender(listElement(createPaged({ sermons: createGroup([SERMON, SECOND_SERMON]) })))

      expect(mockRowFocus.get(SERMON.id)?.native?.focusable).toBe(true)
    })
  })
  test('roves sermon rows through row, menu and the favorite heart on web', async () => {
    await forEachPlatform('web', false, async () => {
      await renderList(createPaged({ sermons: createGroup([SERMON, SECOND_SERMON]) }))
      const container = () =>
        screen.root?.queryAll(node => typeof node.props.onKeyDown === 'function')[0]
      const pressDown = async () => {
        await act(async () => {
          container()?.props.onKeyDown(createKeyDownEvent('ArrowDown'))
        })
      }

      expect(mockRowFocus.get(SERMON.id)?.memberStops).toHaveLength(2)
      expect(mockRowFocus.get(SERMON.id)?.memberStops?.[1]?.tabIndex).toBe(-1)

      await act(async () => {
        mockRowFocus.get(SERMON.id)?.onFocus?.()
      })
      expect(mockRowFocus.get(SERMON.id)?.tabIndex).toBe(0)

      await pressDown()
      expect(mockRowFocus.get(SERMON.id)?.menuTabIndex).toBe(0)
      expect(mockRowFocus.get(SERMON.id)?.memberStops?.[1]?.tabIndex).toBe(-1)

      await pressDown()
      expect(mockRowFocus.get(SERMON.id)?.memberStops?.[0]?.tabIndex).toBe(-1)
      expect(mockRowFocus.get(SERMON.id)?.memberStops?.[1]?.tabIndex).toBe(0)

      await pressDown()
      expect(mockRowFocus.get(SERMON.id)?.memberStops?.[1]?.tabIndex).toBe(-1)
      expect(mockRowFocus.get(SECOND_SERMON.id)?.tabIndex).toBe(0)
    })
  })

  test('keeps the heart stop focusable only after the TV list is entered', async () => {
    await forEachPlatform('android', true, async () => {
      const { container } = await renderList(
        createPaged({ sermons: createGroup([SERMON, SECOND_SERMON]) }),
      )
      const gate = container.queryAll(
        node => node.props.focusable === true && typeof node.props.onFocus === 'function',
      )[0]
      expect(gate).toBeTruthy()

      expect(mockRowFocus.get(SERMON.id)?.memberStops?.[1]?.native?.focusable).toBe(false)

      await fireEvent(gate, 'pressIn')
      await fireEvent(gate, 'pressOut')

      expect(mockRowFocus.get(SERMON.id)?.memberStops?.[1]?.native?.focusable).toBe(true)
    })
  })
})
