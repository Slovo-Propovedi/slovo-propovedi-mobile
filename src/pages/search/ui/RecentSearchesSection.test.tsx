import { createCtx } from '@reatom/framework'
import { act, fireEvent, screen, waitFor } from '@testing-library/react-native'
import { type ReactElement } from 'react'
import { Platform, StyleSheet, type ViewInstance } from 'react-native'
import { isSearchFieldFocusedAtom } from 'features/sermon-search'
import { searchHistoryAtom, type SearchHistoryEntry } from 'entities/search-history'
import { type AudioPlayerData } from 'entities/sermon'
import { TRACK_LIST_ITEM_SIZES } from 'entities/track-list'
import { isKeyboardFocusAtom } from 'shared/lib/focus-visibility/isKeyboardFocus'
import { type ListFocusGate } from 'shared/lib/list-navigation'
import { createKeyDownEvent, installContainerTabDom } from 'shared/lib/testing'
import { FocusChainProbe } from 'shared/lib/testing/FocusChainProbe'
import { renderWithProviders } from 'shared/mocks'
import { useBarCollapseOnScroll } from 'shared/ui/layout'
import { FONT_SIZES, INDENTS } from 'shared/ui/theme'
import { RecentSearchesSection } from './RecentSearchesSection'

jest.mock('expo-router', () => ({ useIsFocused: () => true }))

jest.mock('shared/ui/layout/lib/useBarCollapseOnScroll', () => ({
  useBarCollapseOnScroll: jest.fn(),
}))

jest.mock('features/sermon-search/@x/suspension', () => ({
  useIsBarCollapseSuspended: jest.fn(() => false),
}))

const mockUseBarCollapseOnScroll = useBarCollapseOnScroll as jest.MockedFunction<
  typeof useBarCollapseOnScroll
>

// The feature barrel re-exports the player-coupled search UI; these rows only
// need the track/search surface.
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

  const TracksListItem = (props: {
    listFocus?: ListFocusGate
    menuActions?: Array<{ onPress: () => void; text: string }>
    onPress?: () => void
    renderMenuButton?: (button: ReactElement) => ReactElement
    rowGutter?: number
    title: string
  }) => {
    mockRowGutter = props.rowGutter
    const gate = props.listFocus

    return (
      <View
        ref={gate?.rowRef}
        onBlur={gate?.onBlur}
        onPress={props.onPress}
        onFocus={gate?.onFocus}
        tabIndex={gate?.tabIndex}
        style={gate?.highlighted === true ? { backgroundColor: '#f16031' } : undefined}
      >
        <Text>{props.title}</Text>
        <View
          ref={gate?.memberStops?.[0]?.ref}
          onFocus={gate?.memberStops?.[0]?.onFocus}
          accessibilityLabel={`heart-${props.title}`}
          tabIndex={gate?.memberStops?.[0]?.tabIndex}
        />
        <View
          ref={gate?.memberStops?.[1]?.ref}
          onFocus={gate?.memberStops?.[1]?.onFocus}
          accessibilityLabel={`menu-${props.title}`}
          tabIndex={gate?.memberStops?.[1]?.tabIndex ?? gate?.menuTabIndex ?? gate?.tabIndex}
        />
        {props.menuActions?.map(action => (
          <Text key={action.text} onPress={action.onPress}>
            {action.text}
          </Text>
        ))}
      </View>
    )
  }
  TracksListItem.Skeleton = () => <View testID='tracks-list-item-skeleton' />
  const TracksListSkeleton = () => <View testID='tracks-list-skeleton' />

  return {
    ...jest.requireActual('entities/track-list'),
    TracksListItem,
    TracksListSkeleton,
  }
})

const buildSermon = (id: string, title: string): AudioPlayerData => ({
  artist: 'Проповедник',
  artwork: null,
  audioUrl: `https://example.com/${id}.mp3`,
  id,
  title,
})

let mockRowGutter: number | undefined

const buildEntry = (id: string, title: string, savedAt: number): SearchHistoryEntry => ({
  savedAt,
  sermon: buildSermon(id, title),
})

const SECTION_TITLE = 'Недавние поиски'
const CLEAR_LABEL = 'Очистить'
const DIALOG_TITLE = 'Очистить историю поиска?'
const CANCEL_LABEL = 'Отмена'
const REMOVE_FROM_SEARCH_HISTORY = 'Удалить из истории поиска'

// Separators are anonymous decorative views; identify them by the shared
// SearchRowSeparator style (hairline height, flush right, optional left offset).
const getRowSeparators = (marginLeft?: number) =>
  screen.root?.queryAll(
    node => {
      const style = StyleSheet.flatten(node.props.style)
      return (
        style?.height === 1 &&
        style?.marginRight === 0 &&
        (marginLeft === undefined || style?.marginLeft === marginLeft)
      )
    },
    { includeSelf: true },
  ) ?? []

const countRowSeparators = () => getRowSeparators(TRACK_LIST_ITEM_SIZES.textColumnLeftOffset).length

describe('<RecentSearchesSection>', () => {
  let mockOnScroll: jest.Mock
  let mockOnContentSizeChange: jest.Mock

  beforeEach(() => {
    mockRowGutter = undefined
    mockOnScroll = jest.fn()
    mockOnContentSizeChange = jest.fn()
    mockUseBarCollapseOnScroll.mockReturnValue({
      onContentSizeChange: mockOnContentSizeChange,
      onScroll: mockOnScroll,
    })
  })

  test('drives the bar collapse from its scroll', async () => {
    await renderWithProviders(<RecentSearchesSection onPress={jest.fn()} />, {
      ctx: createCtxWithHistory([buildEntry('1', 'Первая', 1)]),
    })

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

  test('renders stored sermons with the header and clear action', async () => {
    const ctx = createCtx()
    searchHistoryAtom(ctx, [buildEntry('1', 'Первая', 2), buildEntry('2', 'Вторая', 1)])

    await renderWithProviders(<RecentSearchesSection onPress={jest.fn()} />, { ctx })

    expect(screen.getByText(SECTION_TITLE)).toBeTruthy()
    expect(screen.getByText(CLEAR_LABEL)).toBeTruthy()
    expect(screen.getByText('Первая')).toBeTruthy()
    expect(screen.getByText('Вторая')).toBeTruthy()
  })

  test('renders the header on the next size token above the old one', async () => {
    await renderWithProviders(<RecentSearchesSection onPress={jest.fn()} />, {
      ctx: createCtxWithHistory([buildEntry('1', 'Первая', 1)]),
    })

    const title = screen.getByText(SECTION_TITLE)
    const clear = screen.getByText(CLEAR_LABEL)

    expect(title).toHaveStyle({ fontSize: FONT_SIZES.h3, fontWeight: '700' })
    // The clear action matches the title size but stays regular weight.
    expect(clear).toHaveStyle({ fontSize: FONT_SIZES.h3, fontWeight: '400' })
    expect(FONT_SIZES.h3).toBeGreaterThan(FONT_SIZES.lg)
    expect(FONT_SIZES.h3).toBeLessThan(FONT_SIZES.h1)
  })

  test('leaves the row gutter to the rows and rules a hairline above them', async () => {
    await renderWithProviders(<RecentSearchesSection onPress={jest.fn()} />, {
      ctx: createCtxWithHistory([buildEntry('1', 'Первая', 1)]),
    })

    const rows = screen.getByTestId('recent-searches-rows')
    const style = StyleSheet.flatten(rows.props.style)

    expect(style?.paddingHorizontal).toBeUndefined()
    expect(style?.borderTopWidth).toBe(StyleSheet.hairlineWidth)
    expect(style?.borderTopColor).toBeDefined()
    // The section header sits on the page gutter, level with the field and title.
    expect(screen.getByText(SECTION_TITLE).parent).toHaveStyle({
      paddingHorizontal: INDENTS.high,
    })
  })

  test('renders nothing without history', async () => {
    await renderWithProviders(<RecentSearchesSection onPress={jest.fn()} />)

    expect(screen.queryByText(SECTION_TITLE)).toBeNull()
  })

  test('separates stored rows without a trailing hairline', async () => {
    const ctx = createCtxWithHistory([buildEntry('1', 'Первая', 2), buildEntry('2', 'Вторая', 1)])

    await renderWithProviders(<RecentSearchesSection onPress={jest.fn()} />, { ctx })

    expect(countRowSeparators()).toBe(1)
    // The compact separator still starts at the 86dp text column.
    expect(getRowSeparators()[0]).toHaveStyle({
      marginLeft: TRACK_LIST_ITEM_SIZES.textColumnLeftOffset,
    })
  })

  test('aligns the rows and separators to the wide gutter', async () => {
    const ctx = createCtxWithHistory([buildEntry('1', 'Первая', 2), buildEntry('2', 'Вторая', 1)])

    await renderWithProviders(<RecentSearchesSection rowGutter={24} onPress={jest.fn()} />, {
      ctx,
    })

    expect(mockRowGutter).toBe(24)
    // 24 gutter + 12 padding + 50 cover + 12 gap = 98.
    expect(getRowSeparators(98)).toHaveLength(1)
  })

  test('draws no separator under a single stored row', async () => {
    await renderWithProviders(<RecentSearchesSection onPress={jest.fn()} />, {
      ctx: createCtxWithHistory([buildEntry('1', 'Первая', 1)]),
    })

    expect(countRowSeparators()).toBe(0)
  })

  test('plays the pressed recent sermon', async () => {
    const onPress = jest.fn()
    const entry = buildEntry('1', 'Первая', 1)

    await renderWithProviders(<RecentSearchesSection onPress={onPress} />, {
      ctx: createCtxWithHistory([entry]),
    })

    await fireEvent.press(screen.getByText('Первая'))

    expect(onPress).toHaveBeenCalledWith(expect.objectContaining({ id: '1' }))
  })

  test('opens its own dialog without touching the field focus', async () => {
    const ctx = createCtxWithHistory([buildEntry('1', 'Первая', 1)])

    await renderWithProviders(<RecentSearchesSection onPress={jest.fn()} />, { ctx })

    await fireEvent.press(screen.getByText(CLEAR_LABEL))

    // Regression: tapping «Очистить» while the field is blurred must not put
    // the bar into the focused arrangement (tab hide + ✕).
    expect(screen.getByText(DIALOG_TITLE)).toBeTruthy()
    expect(ctx.get(isSearchFieldFocusedAtom)).toBe(false)
  })

  test('closes on cancel without touching the field focus', async () => {
    const ctx = createCtxWithHistory([buildEntry('1', 'Первая', 1)])

    await renderWithProviders(<RecentSearchesSection onPress={jest.fn()} />, { ctx })

    await fireEvent.press(screen.getByText(CLEAR_LABEL))
    await fireEvent.press(screen.getByText(CANCEL_LABEL))

    expect(screen.queryByText(DIALOG_TITLE)).toBeNull()
    expect(ctx.get(isSearchFieldFocusedAtom)).toBe(false)
  })

  test('clears the history on confirm without touching the field focus', async () => {
    const ctx = createCtxWithHistory([buildEntry('1', 'Первая', 1)])

    await renderWithProviders(<RecentSearchesSection onPress={jest.fn()} />, { ctx })

    await fireEvent.press(screen.getByText(CLEAR_LABEL))
    await fireEvent.press(screen.getAllByText(CLEAR_LABEL).at(-1) as never)

    await waitFor(() => expect(ctx.get(searchHistoryAtom)).toEqual([]))
    expect(ctx.get(isSearchFieldFocusedAtom)).toBe(false)
  })

  test('removes a single entry through the row menu', async () => {
    const ctx = createCtxWithHistory([buildEntry('1', 'Первая', 2), buildEntry('2', 'Вторая', 1)])

    await renderWithProviders(<RecentSearchesSection onPress={jest.fn()} />, { ctx })

    await fireEvent.press(screen.getAllByText(REMOVE_FROM_SEARCH_HISTORY)[0])

    await waitFor(() =>
      expect(ctx.get(searchHistoryAtom).map(entry => entry.sermon.id)).toEqual(['2']),
    )
  })
})

const createCtxWithHistory = (entries: SearchHistoryEntry[]) => {
  const ctx = createCtx()
  searchHistoryAtom(ctx, entries)
  return ctx
}

describe('<RecentSearchesSection> web roving list', () => {
  let restorePlatform: ReturnType<typeof jest.replaceProperty>

  beforeEach(() => {
    restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
  })

  afterEach(() => {
    restorePlatform.restore()
  })

  const renderRecent = async (entries: SearchHistoryEntry[], extra?: ReactElement) => {
    const ctx = createCtxWithHistory(entries)
    isKeyboardFocusAtom(ctx, true)

    return renderWithProviders(
      <>
        <RecentSearchesSection onPress={jest.fn()} />
        {extra}
      </>,
      { ctx },
    )
  }

  const getRow = (title: string) => {
    let node = screen.getByText(title).parent
    while (node !== null && node.props.tabIndex === undefined) node = node.parent
    if (node === null) throw new Error(`focusable recent row "${title}" was not rendered`)

    return node
  }
  const getHeartStop = (title: string) => screen.getByLabelText(`heart-${title}`)
  const getMenuStop = (title: string) => screen.getByLabelText(`menu-${title}`)
  const getContainer = () =>
    screen.root?.queryAll(node => typeof node.props.onKeyDown === 'function')[0]
  const pressKey = async (key: string) => {
    await act(async () => {
      getContainer()?.props.onKeyDown(createKeyDownEvent(key))
    })
  }

  test('keeps the section scroll host out of the web tab order and free of a UA outline', async () => {
    await renderRecent([buildEntry('1', 'Первая', 1)])
    const scrollView = screen.root?.queryAll(i => i.type === 'RCTScrollView', {
      includeSelf: true,
    })[0]

    expect(scrollView?.props.tabIndex).toBe(-1)
    expect(StyleSheet.flatten(scrollView?.props.style)).toMatchObject({ outlineStyle: 'none' })
  })

  test('roves recent search rows through row, heart and menu stops, highlighting rows only', async () => {
    await renderRecent([buildEntry('1', 'Первая', 2), buildEntry('2', 'Вторая', 1)])
    const first = getRow('Первая')
    const second = getRow('Вторая')

    expect(first.props.tabIndex).toBe(0)
    expect(second.props.tabIndex).toBe(-1)
    expect(getContainer()?.props.tabIndex).toBeUndefined()

    await act(async () => {
      first.props.onFocus()
    })

    expect(getRow('Первая').props.tabIndex).toBe(0)
    expect(StyleSheet.flatten(getRow('Первая').props.style)?.backgroundColor).toBeTruthy()
    expect(StyleSheet.flatten(getRow('Вторая').props.style)?.backgroundColor).toBeUndefined()

    await pressKey('ArrowDown')
    expect(getRow('Первая').props.tabIndex).toBe(-1)
    expect(getRow('Вторая').props.tabIndex).toBe(-1)
    expect(getHeartStop('Первая')?.props.tabIndex).toBe(0)
    expect(getMenuStop('Первая')?.props.tabIndex).toBe(-1)

    await pressKey('ArrowDown')
    expect(getHeartStop('Первая')?.props.tabIndex).toBe(-1)
    expect(getMenuStop('Первая')?.props.tabIndex).toBe(0)

    await pressKey('ArrowDown')
    expect(getMenuStop('Первая')?.props.tabIndex).toBe(-1)
    expect(getRow('Вторая').props.tabIndex).toBe(0)
    expect(getRow('Первая').props.tabIndex).toBe(-1)
  })

  test('Tab leaves the recent list on the tabbable after its container', async () => {
    await renderRecent([buildEntry('1', 'Первая', 1)])
    const container = getContainer()
    if (!container) throw new Error('recent list container was not rendered')
    const env = installContainerTabDom(container)
    try {
      await act(async () => {
        getRow('Первая').props.onFocus()
      })
      await pressKey('Tab')

      expect(env.dom.getActive()?.id).toBe('after')
      expect(getRow('Первая').props.tabIndex).toBe(0)
      expect(StyleSheet.flatten(getRow('Первая').props.style)?.backgroundColor).toBeUndefined()
    } finally {
      env.restore()
    }
  })

  test('arrow boundaries wrap inside the recent searches list', async () => {
    const pageSearchNode = { focus: jest.fn() }
    const miniPillNode = { focus: jest.fn() }
    await renderRecent(
      [buildEntry('1', 'Первая', 1)],
      <>
        <FocusChainProbe slot='pageSearch' node={pageSearchNode as unknown as ViewInstance} />
        <FocusChainProbe slot='miniPill' node={miniPillNode as unknown as ViewInstance} />
      </>,
    )

    await act(async () => {
      getRow('Первая').props.onFocus()
    })
    await pressKey('ArrowUp')
    expect(pageSearchNode.focus).not.toHaveBeenCalled()
    expect(getMenuStop('Первая')?.props.tabIndex).toBe(0)

    await act(async () => {
      getRow('Первая').props.onFocus()
    })
    await pressKey('ArrowDown')
    await pressKey('ArrowDown')
    await pressKey('ArrowDown')

    expect(miniPillNode.focus).not.toHaveBeenCalled()
    expect(getRow('Первая').props.tabIndex).toBe(0)
  })
})
