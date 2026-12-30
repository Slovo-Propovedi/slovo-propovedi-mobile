import { act, fireEvent, screen } from '@testing-library/react-native'
import { createRef, useEffect } from 'react'
import { FlatList, Platform, StyleSheet, Text, View, type ViewInstance } from 'react-native'
import * as Reanimated from 'react-native-reanimated'
import { type SharedValue, useSharedValue } from 'react-native-reanimated'
import { setVerticalScrollThumbColor } from 'scrollbar-tint'
import { type TestInstance } from 'test-renderer'
import { type PlaylistData } from 'entities/playlist'
import { type SermonData } from 'entities/sermon'
import { isKeyboardFocusAtom } from 'shared/lib/focus-visibility/isKeyboardFocus'
import {
  useFocusTargetRegistration,
  useHeaderFocusEscape,
  useSheetChromeDownFocus,
} from 'shared/lib/list-navigation'
import { createKeyDownEvent, createKeyEvent } from 'shared/lib/testing'
import { getSharedTestCtx, renderWithProviders } from 'shared/mocks'
import { FOCUS_RING_TEST_ID, useListFocusTargetId } from 'shared/ui'
import { INDENTS, MIN_TOUCH_TARGET } from 'shared/ui/theme'
import { WIDE_QUEUE_FADE_HEIGHT } from '../../lib/wideQueueFade'
import { inlineListFocusAtom } from '../../model/inlineListFocusAtom'
import { showPlaylistAtom } from '../../model/showPlaylistAtom'
import { PLAYER_ROWS_GAP } from './expandedControlsStyles'
import { PlaylistInlineList } from './PlaylistInlineList'
import {
  INLINE_PLAYER_COLD_INITIAL_NUM_TO_RENDER,
  INLINE_PLAYER_LIST_TUNING,
} from './playlistInlineListConfig'
import {
  PLAYLIST_INLINE_FOCUS_RING_INSET,
  playlistInlineListContent,
} from './PlaylistInlineView.styles'

jest.mock('expo-router', () => ({
  useIsFocused: () => true,
}))

jest.mock('react-native/Libraries/ReactNative/RendererProxy', () => ({
  ...jest.requireActual('react-native/Libraries/ReactNative/RendererProxy'),
  findNodeHandle: (node: unknown) =>
    node === null || node === undefined ? null : ((node as { id?: number }).id ?? 77),
}))

const mockSetVerticalScrollThumbColor = jest.mocked(setVerticalScrollThumbColor)

jest.mock('react-native/Libraries/Components/TV/useTVEventHandler', () => ({
  __esModule: true,
  default: jest.fn(),
}))

const mockUseTVEventHandler = (
  jest.requireMock('react-native/Libraries/Components/TV/useTVEventHandler') as {
    default: jest.Mock<void, [(event: { eventKeyAction?: number; eventType: string }) => void]>
  }
).default

const fireTVEvent = async (event: { eventKeyAction?: number; eventType: string }) => {
  const handlers = new Set(mockUseTVEventHandler.mock.calls.map(call => call[0]))

  await act(async () => {
    for (const handler of handlers) handler(event)
  })
}

const mockPlayNewSermon = jest.fn()
const mockRequestNativeFocus = jest.fn()

jest.mock('shared/lib/tv/requestNativeFocus', () => ({
  requestNativeFocus: (node: unknown) => mockRequestNativeFocus(node),
}))

jest.mock('./usePlaylistInlineScrollGuards', () => ({
  usePlaylistInlineScrollGuards: () => ({
    handleDragEnd: jest.fn(),
    handleDragStart: jest.fn(),
    handleMomentumEnd: jest.fn(),
    handleMomentumStart: jest.fn(),
    isUserScrolling: () => false,
  }),
}))

jest.mock('entities/player', () => {
  const { atom } = jest.requireActual('@reatom/framework')

  return {
    currentAudioAtom: atom(null, 'mockCurrentAudioAtom'),
    isPlayingAtom: atom(false, 'mockIsPlayingAtom'),
    usePlayNewSermon: () => mockPlayNewSermon,
  }
})

jest.mock('entities/offline-cache', () => {
  const { atom } = jest.requireActual('@reatom/framework')
  const cacheState = {
    isCached: false,
    isCacheDisabled: false,
    isDownloading: false,
    isQueued: false,
    isSermonCachingEnabled: true,
    progressValue: -1,
    toggleCache: jest.fn(),
    visualState: 'cloud',
  }

  return {
    cacheUpdateTriggerAtom: atom(0, 'mockCacheUpdateTriggerAtom'),
    useTrackItemCache: () => cacheState,
  }
})

jest.mock('entities/listening-history', () => ({
  buildHistoryMenuActions: jest.fn(() => []),
  useHistoryProgress: () => undefined,
  useHistoryProgressMap: () => new Map<string, number>(),
  useHistorySermonIds: () => new Set<string>(),
}))

jest.mock('entities/track-list', () => {
  const { Pressable, Text: MockText, View: MockView } = jest.requireActual('react-native')

  return {
    TRACK_LIST_ITEM_SIZES: jest.requireActual('entities/track-list').TRACK_LIST_ITEM_SIZES,
    TracksListItem: ({
      listFocus,
      onPress,
      title,
    }: {
      listFocus?: {
        highlighted: boolean
        menuTabIndex?: -1 | 0
        onFocus?: () => void
        tabIndex: -1 | 0
      }
      onPress: () => void
      title: string
    }) => (
      <MockView
        testID={`row-${title}`}
        accessibilityLabel={title}
        accessibilityRole='button'
        onFocus={listFocus?.onFocus}
        tabIndex={listFocus?.tabIndex}
        style={listFocus?.highlighted === true ? { borderWidth: 1 } : undefined}
      >
        <Pressable onPress={onPress}>
          <MockText>{title}</MockText>
        </Pressable>
        {listFocus?.menuTabIndex === undefined ? null : (
          <MockView testID={`menu-${title}`} tabIndex={listFocus.menuTabIndex} />
        )}
      </MockView>
    ),
  }
})

const makeSermon = (id: string): SermonData => ({
  artist: 'Author',
  artwork: null,
  audioUrl: `https://example.com/${id}.mp3`,
  id,
  title: `Sermon ${id}`,
})

const SERMONS = [makeSermon('s1'), makeSermon('s2'), makeSermon('s3')]

const PLAYLIST: PlaylistData = {
  artwork: null,
  id: 'playlist-1',
  sermons: SERMONS,
  title: 'Плейлист',
}

const COMPACT_HEADER_TEXT = 'compact-header'
const STICKY_HEADER_TEXT = 'sticky-header'
const MODEL_MISSING = 'inline list focus model was not published'
const FALLBACK_AUDIO_ID = 'outside-playlist'

const ListHarness = ({
  currentAudioId = FALLBACK_AUDIO_ID,
  headerBlockHeight,
  isCascadeOpen,
  isListSettled,
  isOpen,
  isWide,
  listHeader,
  onScrollY,
  playlist,
  sheetContainerRef,
  stickyHeader,
}: {
  currentAudioId?: string
  headerBlockHeight?: number
  isCascadeOpen?: boolean
  isListSettled?: boolean
  isOpen?: boolean
  isWide?: boolean
  listHeader?: React.ReactElement
  onScrollY?: (scrollY: SharedValue<number>) => void
  playlist: PlaylistData
  sheetContainerRef?: React.RefObject<null | ViewInstance>
  stickyHeader?: React.ReactElement
}) => {
  const scrollY = useSharedValue(0)
  onScrollY?.(scrollY)

  return (
    <PlaylistInlineList
      isOpen={isOpen}
      isWide={isWide}
      scrollY={scrollY}
      playlist={playlist}
      onAddToPlaylist={jest.fn()}
      isCascadeOpen={isCascadeOpen}
      isListSettled={isListSettled}
      currentAudioId={currentAudioId}
      headerBlockHeight={headerBlockHeight}
      sheetContainerRef={sheetContainerRef}
      listHeader={listHeader ?? <Text>{COMPACT_HEADER_TEXT}</Text>}
      stickyHeader={stickyHeader ?? <Text>{STICKY_HEADER_TEXT}</Text>}
    />
  )
}

const SheetChromeProbe = ({ label }: { label: string }) => {
  const listTargetId = useListFocusTargetId()
  const register = useFocusTargetRegistration('sheetMenu')

  return (
    <Text testID={label} ref={register as never}>
      {listTargetId === undefined ? 'none' : String(listTargetId)}
    </Text>
  )
}

const renderListWith = (
  playlist: PlaylistData,
  onScrollY?: (scrollY: SharedValue<number>) => void,
) => renderWithProviders(<ListHarness playlist={playlist} onScrollY={onScrollY} />)

const renderList = () => renderListWith(PLAYLIST)

const getScrollView = () =>
  screen.root?.queryAll(node => Array.isArray(node.props.stickyHeaderIndices))[0]

const fireListLayout = async (
  layout: { height: number; width?: number; x?: number; y?: number } = { height: 480 },
) => {
  const list = screen.root?.queryAll(
    instance => typeof instance.props.onLayout === 'function' && instance.props.onScroll,
  )[0]
  if (!list) throw new Error('the list layout handler was not found')

  await act(async () => {
    list.props.onLayout({ nativeEvent: { layout } })
  })

  return list
}

const findFocusContainer = (list: TestInstance): TestInstance => {
  let node: null | TestInstance = list.parent

  while (node !== null) {
    if (node.props.focusable !== undefined) return node
    node = node.parent
  }

  throw new Error('the list focus container was not found')
}

describe('<PlaylistInlineList> web keyboard hints', () => {
  let restorePlatform: ReturnType<typeof jest.replaceProperty>

  beforeEach(() => {
    jest.clearAllMocks()
    showPlaylistAtom(getSharedTestCtx(), true)
    isKeyboardFocusAtom(getSharedTestCtx(), true)
    restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
  })

  afterEach(() => {
    restorePlatform.restore()
  })

  test('shows the sheet queue chip while entered and hides it when the keyboard modality disarms', async () => {
    await renderList()
    const ctx = getSharedTestCtx()
    const model = ctx.get(inlineListFocusAtom)
    if (!model) throw new Error(MODEL_MISSING)

    await act(async () => {
      model.enter(ctx)
    })

    expect(screen.getByText('Tab')).toBeTruthy()
    expect(screen.getByText('выход из списка')).toBeTruthy()
    expect(screen.getByText('↑/↓')).toBeTruthy()
    expect(screen.getByText('по трекам')).toBeTruthy()

    await act(async () => {
      isKeyboardFocusAtom(ctx, false)
    })

    expect(screen.queryByText('выход из списка')).toBeNull()
    expect(screen.queryByText('по трекам')).toBeNull()
  })
})

describe('<PlaylistInlineList>', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    showPlaylistAtom(getSharedTestCtx(), true)
    isKeyboardFocusAtom(getSharedTestCtx(), false)
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  const ancestorWithZeroOpacity = (node: null | TestInstance): null | TestInstance => {
    let current = node?.parent ?? null

    while (current !== null) {
      if (StyleSheet.flatten(current.props?.style)?.opacity === 0) return current
      current = current.parent
    }

    return null
  }

  test('cold open renders a reduced first batch and fades its rows in from transparent', async () => {
    await renderWithProviders(<ListHarness isCascadeOpen playlist={PLAYLIST} />)

    expect(getScrollView()?.props.initialNumToRender).toBe(INLINE_PLAYER_COLD_INITIAL_NUM_TO_RENDER)
    const firstRow = screen.getByText('Sermon s1')
    expect(ancestorWithZeroOpacity(firstRow)).toBeTruthy()
  })

  test('warmed open renders the full first batch with no entrance wrapper', async () => {
    await renderWithProviders(<ListHarness playlist={PLAYLIST} />)

    expect(getScrollView()?.props.initialNumToRender).toBe(
      INLINE_PLAYER_LIST_TUNING.initialNumToRender,
    )
    const firstRow = screen.getByText('Sermon s1')
    expect(ancestorWithZeroOpacity(firstRow)).toBeNull()
  })

  test('leaves the FlatList without flex:1 so the TV list viewport does not collapse', async () => {
    await renderList()

    expect(StyleSheet.flatten(getScrollView()?.props.style)?.flex).toBeUndefined()
  })

  test('requests focus on the list container once the sheet settles on TV', async () => {
    const restoreIsTV = jest.spyOn(Platform, 'isTV', 'get').mockReturnValue(true)
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'android')
    const waitFocus = async () => {
      await act(async () => {
        await new Promise(resolve => setTimeout(resolve, 30))
      })
    }

    try {
      const { rerender } = await renderWithProviders(
        <ListHarness playlist={PLAYLIST} isListSettled={false} />,
      )
      await waitFocus()
      expect(mockRequestNativeFocus).not.toHaveBeenCalled()

      await rerender(<ListHarness isListSettled playlist={PLAYLIST} />)
      await waitFocus()
      expect(mockRequestNativeFocus).toHaveBeenCalled()
    } finally {
      restoreIsTV.mockRestore()
      restorePlatform.restore()
    }
  })

  test('exits focus to the list container itself instead of jumping to the toggle', async () => {
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'android')
    const restoreIsTV = jest.spyOn(Platform, 'isTV', 'get').mockReturnValue(true)
    const ctx = getSharedTestCtx()

    try {
      await renderWithProviders(<ListHarness playlist={PLAYLIST} />, { ctx })
      const model = ctx.get(inlineListFocusAtom)
      if (!model) throw new Error(MODEL_MISSING)

      await act(async () => {
        await new Promise(resolve => setTimeout(resolve, 30))
      })
      mockRequestNativeFocus.mockClear()
      await act(async () => {
        model.enter(ctx)
      })
      await act(async () => {
        model.exit(ctx)
      })
      await act(async () => {
        await new Promise(resolve => setTimeout(resolve, 30))
      })

      expect(mockRequestNativeFocus).toHaveBeenCalledTimes(1)
      expect(mockRequestNativeFocus.mock.calls[0]?.[0]).not.toBeUndefined()

      const listNode = screen.root?.queryAll(
        instance => typeof instance.props.onLayout === 'function' && instance.props.onScroll,
      )[0]
      if (!listNode) throw new Error('the list node was not found')
      const containerNode = findFocusContainer(listNode)
      await act(async () => {
        containerNode.props.onFocus?.()
      })

      expect(screen.root?.queryAll(node => node.props.testID === FOCUS_RING_TEST_ID)).toHaveLength(
        1,
      )
    } finally {
      restoreIsTV.mockRestore()
      restorePlatform.restore()
    }
  })

  test('exposes the live list container tag to chrome for its Down route after a blur', async () => {
    const restoreIsTV = jest.spyOn(Platform, 'isTV', 'get').mockReturnValue(true)
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'android')

    try {
      await renderWithProviders(
        <ListHarness playlist={PLAYLIST} listHeader={<SheetChromeProbe label='chrome-probe' />} />,
      )

      expect(screen.getByTestId('chrome-probe')).toHaveTextContent('77')

      const list = screen.root?.queryAll(
        instance => typeof instance.props.onLayout === 'function' && instance.props.onScroll,
      )[0]
      if (!list) throw new Error('the list node was not found')
      const containerNode = findFocusContainer(list)

      // Focus leaves the container for the chrome, then the header still routes
      // Down to the same live container tag through the context.
      await act(async () => {
        containerNode.props.onFocus?.({ nativeEvent: { target: 77 } })
      })
      await act(async () => {
        containerNode.props.onBlur?.({ nativeEvent: { target: 77 } })
      })

      expect(screen.getByTestId('chrome-probe')).toHaveTextContent('77')
      expect(containerNode.props.focusable).toBe(true)
      expect(containerNode.props.nextFocusUp).toBe(77)
    } finally {
      restoreIsTV.mockRestore()
      restorePlatform.restore()
    }
  })

  test('trims the measured header and info block from the tv focus viewport', async () => {
    const restoreIsTV = jest.spyOn(Platform, 'isTV', 'get').mockReturnValue(true)
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'android')

    try {
      await renderWithProviders(<ListHarness playlist={PLAYLIST} headerBlockHeight={160} />)
      const list = await fireListLayout({ height: 480, width: 400, x: 4, y: 40 })
      const containerNode = findFocusContainer(list)

      await act(async () => {
        containerNode.props.onFocus?.()
      })

      const ring = StyleSheet.flatten(
        screen.root?.queryAll(node => node.props.testID === FOCUS_RING_TEST_ID)[0]?.props.style,
      )
      expect(ring).toMatchObject({ height: 320, left: 8, top: 200, width: 392 })

      const chipLayer = screen.root?.queryAll(node => {
        const style = StyleSheet.flatten(node.props.style)

        return style?.position === 'absolute' && style?.zIndex === 2
      })[0]
      expect(StyleSheet.flatten(chipLayer?.props.style)).toMatchObject({
        left: 8,
        top: 200 + INDENTS.medium,
        width: 392,
      })
    } finally {
      restoreIsTV.mockRestore()
      restorePlatform.restore()
    }
  })

  test('insets the focus ring frame horizontally inside the scroll viewport on TV', async () => {
    const restoreIsTV = jest.spyOn(Platform, 'isTV', 'get').mockReturnValue(true)
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'android')

    try {
      await renderWithProviders(<ListHarness playlist={PLAYLIST} />)
      const list = await fireListLayout({ height: 480, width: 400, x: 0, y: 0 })
      const containerNode = findFocusContainer(list)

      await act(async () => {
        containerNode.props.onFocus?.()
      })

      const ring = StyleSheet.flatten(
        screen.root?.queryAll(node => node.props.testID === FOCUS_RING_TEST_ID)[0]?.props.style,
      )
      expect(ring).toMatchObject({
        height: 480,
        left: PLAYLIST_INLINE_FOCUS_RING_INSET,
        top: 0,
        width: 400 - PLAYLIST_INLINE_FOCUS_RING_INSET * 2,
      })
    } finally {
      restoreIsTV.mockRestore()
      restorePlatform.restore()
    }
  })

  test('keeps the viewport top untrimmed off TV even when the header height is measured', async () => {
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'android')
    // Non-TV Android only draws rings after a hardware navigation key armed
    // the modality; arm it like a connected keyboard would.
    isKeyboardFocusAtom(getSharedTestCtx(), true)

    try {
      await renderWithProviders(<ListHarness playlist={PLAYLIST} headerBlockHeight={160} />)
      const list = await fireListLayout({ height: 480, width: 400, x: 4, y: 40 })
      const containerNode = findFocusContainer(list)

      await act(async () => {
        containerNode.props.onFocus?.()
      })

      const ring = StyleSheet.flatten(
        screen.root?.queryAll(node => node.props.testID === FOCUS_RING_TEST_ID)[0]?.props.style,
      )
      expect(ring).toMatchObject({ height: 480, left: 8, top: 40, width: 392 })
    } finally {
      restorePlatform.restore()
    }
  })

  test('draws no container ring on a touch device until a keyboard arm event', async () => {
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'android')
    const ctx = getSharedTestCtx()

    try {
      await renderWithProviders(<ListHarness playlist={PLAYLIST} />)
      const list = await fireListLayout({ height: 480, width: 400, x: 4, y: 40 })
      const containerNode = findFocusContainer(list)

      await act(async () => {
        containerNode.props.onFocus?.()
      })
      expect(screen.root?.queryAll(node => node.props.testID === FOCUS_RING_TEST_ID)).toHaveLength(
        0,
      )

      await act(async () => {
        isKeyboardFocusAtom(ctx, true)
      })
      expect(screen.root?.queryAll(node => node.props.testID === FOCUS_RING_TEST_ID)).toHaveLength(
        1,
      )
    } finally {
      restorePlatform.restore()
    }
  })

  test('reports the live list offset to the shared scroll value', async () => {
    const handlerSpy = jest.spyOn(Reanimated, 'useAnimatedScrollHandler')
    const scrollRef: { current: null | SharedValue<number> } = { current: null }

    await renderListWith(PLAYLIST, scrollY => {
      scrollRef.current = scrollY
    })

    const handler = handlerSpy.mock.calls[0]?.[0] as {
      onScroll: (event: { contentOffset: { y: number } }) => void
    }

    await act(async () => {
      handler.onScroll({ contentOffset: { y: 120 } })
    })

    if (!scrollRef.current) throw new Error('scroll value was not exposed')
    expect(scrollRef.current.value).toBe(120)
  })

  test('renders the compact cover as the list header and the playlist header as the sticky item', async () => {
    const { getByText } = await renderList()

    expect(getByText(COMPACT_HEADER_TEXT)).toBeTruthy()
    expect(getByText(STICKY_HEADER_TEXT)).toBeTruthy()
  })

  test('marks the playlist header cell sticky, never the compact cover', async () => {
    await renderList()

    expect(getScrollView()?.props.stickyHeaderIndices).toEqual([1])
  })

  test('renders a borderless list without separators or a top hairline', async () => {
    await renderList()

    const dividerNodes = screen.root?.queryAll(instance => {
      const style = StyleSheet.flatten(instance.props.style)

      return style?.height === 1 && style?.marginVertical !== undefined
    })
    const hairlineNodes = screen.root?.queryAll(
      instance =>
        StyleSheet.flatten(instance.props.style)?.borderTopWidth === StyleSheet.hairlineWidth,
    )

    expect(dividerNodes).toHaveLength(0)
    expect(hairlineNodes).toHaveLength(0)
  })

  test('keeps the list content free of a reserved top block', () => {
    expect(playlistInlineListContent).toEqual(
      expect.objectContaining({ paddingBottom: expect.any(Number) }),
    )
    expect(playlistInlineListContent).not.toHaveProperty('paddingTop')
    expect(playlistInlineListContent).not.toHaveProperty('paddingLeft')
    expect(playlistInlineListContent).not.toHaveProperty('paddingRight')
  })

  test('extends the wide list bottom air so the last row clears the fade band', async () => {
    await renderWithProviders(<ListHarness isWide playlist={PLAYLIST} />)
    const style = StyleSheet.flatten(getScrollView()?.props.contentContainerStyle)

    expect(style?.paddingBottom).toBeGreaterThan(playlistInlineListContent.paddingBottom)
    expect(style?.paddingBottom).toBeGreaterThanOrEqual(
      WIDE_QUEUE_FADE_HEIGHT + MIN_TOUCH_TARGET + PLAYER_ROWS_GAP,
    )
  })

  test('keeps the narrow list bottom air unchanged', async () => {
    await renderList()
    const style = StyleSheet.flatten(getScrollView()?.props.contentContainerStyle)

    expect(style?.paddingBottom).toBe(playlistInlineListContent.paddingBottom)
  })

  test('renders every playlist sermon as a row', async () => {
    const { getByText } = await renderList()

    SERMONS.forEach(sermon => expect(getByText(sermon.title)).toBeTruthy())
  })

  test('plays the pressed sermon and keeps the list mounted', async () => {
    const { getByText, queryByText } = await renderList()

    await act(async () => {
      fireEvent.press(getByText(SERMONS[1].title))
    })

    expect(mockPlayNewSermon).toHaveBeenCalledWith({ playlist: PLAYLIST, sermon: SERMONS[1] })
    expect(queryByText(SERMONS[0].title)).toBeTruthy()
  })

  test('does not play a sermon without audio', async () => {
    const unplayable: PlaylistData = {
      ...PLAYLIST,
      sermons: [{ ...makeSermon('s1'), audioUrl: null }],
    }

    const { getByText } = await renderListWith(unplayable)

    await act(async () => {
      fireEvent.press(getByText('Sermon s1'))
    })

    expect(mockPlayNewSermon).not.toHaveBeenCalled()
  })

  test('native keeps the queue rows on their default tab semantics', async () => {
    const { getByTestId } = await renderList()
    const row = getByTestId(`row-${SERMONS[0].title}`)

    expect(row.props.tabIndex).toBeUndefined()
  })

  test('native keeps the list scroll host free of the web tab guard', async () => {
    await renderList()

    expect(getScrollView()?.props.tabIndex).toBeUndefined()
    expect(StyleSheet.flatten(getScrollView()?.props.style)?.outlineStyle).toBeUndefined()
  })
})

describe('<PlaylistInlineList> continuation queue', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    showPlaylistAtom(getSharedTestCtx(), true)
    isKeyboardFocusAtom(getSharedTestCtx(), false)
  })

  test('starts the rows at the sermon after the current one', async () => {
    const { getByText, queryByText } = await renderWithProviders(
      <ListHarness playlist={PLAYLIST} currentAudioId='s1' />,
    )

    expect(getByText(COMPACT_HEADER_TEXT)).toBeTruthy()
    expect(getByText(STICKY_HEADER_TEXT)).toBeTruthy()
    expect(getByText(SERMONS[1].title)).toBeTruthy()
    expect(getByText(SERMONS[2].title)).toBeTruthy()
    expect(queryByText(SERMONS[0].title)).toBeNull()
  })

  test('plays a continuation row with the full playlist context', async () => {
    const { getByText } = await renderWithProviders(
      <ListHarness playlist={PLAYLIST} currentAudioId='s1' />,
    )

    await act(async () => {
      fireEvent.press(getByText(SERMONS[2].title))
    })

    expect(mockPlayNewSermon).toHaveBeenCalledWith({ playlist: PLAYLIST, sermon: SERMONS[2] })
  })

  test('renders only the header cells when the current sermon is the last one', async () => {
    const { getByText, queryByText } = await renderWithProviders(
      <ListHarness playlist={PLAYLIST} currentAudioId='s3' />,
    )

    expect(getByText(COMPACT_HEADER_TEXT)).toBeTruthy()
    expect(getByText(STICKY_HEADER_TEXT)).toBeTruthy()
    SERMONS.forEach(sermon => expect(queryByText(sermon.title)).toBeNull())
  })

  test('falls back to the full playlist when the current sermon is not in it', async () => {
    const { getByText } = await renderWithProviders(
      <ListHarness playlist={PLAYLIST} currentAudioId={FALLBACK_AUDIO_ID} />,
    )

    SERMONS.forEach(sermon => expect(getByText(sermon.title)).toBeTruthy())
  })
})

describe('<PlaylistInlineList> keyboard focus (web)', () => {
  let restorePlatform: ReturnType<typeof jest.replaceProperty>
  let scrollToIndexSpy: jest.SpyInstance

  beforeEach(() => {
    jest.clearAllMocks()
    isKeyboardFocusAtom(getSharedTestCtx(), true)
    restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    scrollToIndexSpy = jest
      .spyOn(FlatList.prototype, 'scrollToIndex')
      .mockImplementation(() => undefined)
  })

  afterEach(() => {
    restorePlatform.restore()
    scrollToIndexSpy.mockRestore()
  })

  const renderRows = async () => {
    const result = await renderList()
    const getRow = (index: number) => result.getByTestId(`row-${SERMONS[index].title}`)
    const pressKey = (key: string) =>
      act(async () => {
        const handler = result.container.queryAll(
          node => typeof node.props.onKeyDown === 'function',
        )[0]
        handler?.props.onKeyDown(createKeyDownEvent(key))
      })
    const focusRow = (index: number) =>
      act(async () => {
        getRow(index).props.onFocus()
      })

    return { ...result, focusRow, getRow, pressKey }
  }

  const isHighlighted = (row: { props: { style?: unknown } }) =>
    StyleSheet.flatten(row.props.style as never)?.borderWidth === 1

  test('keeps the first queue row as the single entry tab stop', async () => {
    const { getByTestId, getRow } = await renderRows()

    expect(getRow(0).props.tabIndex).toBe(0)
    expect(getByTestId(`menu-${SERMONS[0].title}`).props.tabIndex).toBe(-1)
    expect(getRow(1).props.tabIndex).toBe(-1)
  })

  test('entry focus enters the queue without a scroll jump', async () => {
    const { focusRow, getRow } = await renderRows()

    await focusRow(0)

    expect(getRow(0).props.tabIndex).toBe(0)
    expect(isHighlighted(getRow(0))).toBe(true)
    expect(scrollToIndexSpy).not.toHaveBeenCalled()
  })

  test('arrows rove through rows and menus in the data index space', async () => {
    const { focusRow, getByTestId, getRow, pressKey } = await renderRows()

    await focusRow(0)
    await pressKey('ArrowDown')

    // Queue row 0 is data cell 1: the sticky header item is accounted for.
    expect(getByTestId(`menu-${SERMONS[0].title}`).props.tabIndex).toBe(0)
    expect(scrollToIndexSpy).toHaveBeenLastCalledWith({
      animated: true,
      index: 1,
      viewPosition: 0.5,
    })

    await pressKey('ArrowDown')

    expect(getRow(1).props.tabIndex).toBe(0)
    expect(isHighlighted(getRow(1))).toBe(true)
    expect(scrollToIndexSpy).toHaveBeenLastCalledWith({
      animated: true,
      index: 2,
      viewPosition: 0.5,
    })
  })

  test('focusing a lower row enters the queue there without scrolling', async () => {
    const { focusRow, getRow } = await renderRows()

    await focusRow(2)

    expect(getRow(2).props.tabIndex).toBe(0)
    expect(isHighlighted(getRow(2))).toBe(true)
    expect(getRow(0).props.tabIndex).toBe(-1)
    expect(scrollToIndexSpy).not.toHaveBeenCalled()
  })

  test('Tab while entered hands the queue back to the page on the remembered stop', async () => {
    const { focusRow, getByTestId, getRow, pressKey } = await renderRows()

    await focusRow(0)
    await pressKey('ArrowDown')
    await pressKey('Tab')

    expect(getByTestId(`menu-${SERMONS[0].title}`).props.tabIndex).toBe(0)
    expect(getRow(0).props.tabIndex).toBe(-1)
    expect(isHighlighted(getRow(0))).toBe(false)
    expect(getRow(1).props.tabIndex).toBe(-1)
  })

  test('leaving and returning while the queue stays open restores the last focused row', async () => {
    const ctx = getSharedTestCtx()
    showPlaylistAtom(ctx, true)
    const { focusRow, getRow, pressKey } = await renderRows()

    await focusRow(2)
    expect(isHighlighted(getRow(2))).toBe(true)
    await pressKey('Tab')
    expect(isHighlighted(getRow(2))).toBe(false)

    // Outside the list only the remembered row is the entry Tab stop.
    expect(getRow(2).props.tabIndex).toBe(0)
    expect(getRow(0).props.tabIndex).toBe(-1)

    // Returning enters the list on that remembered row, not the first one.
    await focusRow(2)
    expect(isHighlighted(getRow(2))).toBe(true)
    expect(getRow(0).props.tabIndex).toBe(-1)
  })

  test('closing the queue resets the remembered row so reopening starts on the first row', async () => {
    const ctx = getSharedTestCtx()
    showPlaylistAtom(ctx, true)
    const { focusRow, getRow, pressKey } = await renderRows()

    await focusRow(2)
    await pressKey('Tab')
    expect(getRow(2).props.tabIndex).toBe(0)

    await act(async () => {
      showPlaylistAtom(ctx, false)
    })
    await act(async () => {
      showPlaylistAtom(ctx, true)
    })

    expect(getRow(0).props.tabIndex).toBe(0)
    expect(getRow(2).props.tabIndex).toBe(-1)
  })

  test('keeps the list scroll host out of the Tab order and hides its UA outline on web', async () => {
    await renderList()
    const list = getScrollView()

    expect(list?.props.tabIndex).toBe(-1)
    expect(StyleSheet.flatten(list?.props.style)?.outlineStyle).toBe('none')
  })

  test('exposes the sheet container node through the handoff ref on web', async () => {
    const sheetContainerRef = createRef<ViewInstance>()

    await renderWithProviders(
      <ListHarness playlist={PLAYLIST} sheetContainerRef={sheetContainerRef} />,
    )

    expect(sheetContainerRef.current).not.toBeNull()
  })

  test('leaves Tab on excluded sheet chrome to the browser', async () => {
    const { container, focusRow, getRow } = await renderRows()
    await focusRow(0)
    const excludedTarget = {
      closest: (selector: string) =>
        selector === '[data-list-focus-exclude]' ? ({} as unknown) : null,
    }
    const shiftTab = createKeyEvent({ key: 'Tab', shiftKey: true, target: excludedTarget })
    const tab = createKeyEvent({ key: 'Tab', target: excludedTarget })

    await act(async () => {
      const handler = container.queryAll(node => typeof node.props.onKeyDown === 'function')[0]
      handler?.props.onKeyDown(shiftTab)
      handler?.props.onKeyDown(tab)
    })

    expect(shiftTab.preventDefault).not.toHaveBeenCalled()
    expect(tab.preventDefault).not.toHaveBeenCalled()
    expect(shiftTab.stopPropagation).not.toHaveBeenCalled()
    expect(tab.stopPropagation).not.toHaveBeenCalled()
    expect(isHighlighted(getRow(0))).toBe(true)
  })
})

const ChromeDownProbe = () => {
  const { focusHandlersFor } = useSheetChromeDownFocus()
  const handlers = focusHandlersFor('menu')

  return (
    <View testID='chrome-menu' onBlur={handlers.onBlur} onFocus={handlers.onFocus}>
      <Text>menu</Text>
    </View>
  )
}

describe('<PlaylistInlineList> sheet scroll symmetry and chrome Down route', () => {
  let restoreIsTV: ReturnType<typeof jest.spyOn>
  let restorePlatform: ReturnType<typeof jest.replaceProperty>

  beforeEach(() => {
    jest.clearAllMocks()
    showPlaylistAtom(getSharedTestCtx(), true)
    isKeyboardFocusAtom(getSharedTestCtx(), false)
    restoreIsTV = jest.spyOn(Platform, 'isTV', 'get').mockReturnValue(true)
    restorePlatform = jest.replaceProperty(Platform, 'OS', 'android')
  })

  afterEach(() => {
    mockUseTVEventHandler.mockClear()
    restoreIsTV.mockRestore()
    restorePlatform.restore()
    jest.restoreAllMocks()
  })

  test('keeps the TV scroll view unscrollable until the queue is entered', async () => {
    await renderList()

    expect(getScrollView()?.props.scrollEnabled).toBe(false)

    const ctx = getSharedTestCtx()
    const model = ctx.get(inlineListFocusAtom)
    if (!model) throw new Error(MODEL_MISSING)
    await act(async () => {
      model.enter(ctx)
    })

    expect(getScrollView()?.props.scrollEnabled).toBe(true)
  })

  test('routes chrome Down to the container node and shows its ring', async () => {
    await renderWithProviders(
      <ListHarness playlist={PLAYLIST} stickyHeader={<ChromeDownProbe />} />,
    )
    const list = await fireListLayout()
    const containerNode = findFocusContainer(list)
    // The settled sheet requests focus on the container on mount; capture that
    // native node so the Down route can be compared against it.
    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 20))
    })
    const containerFocusNode = mockRequestNativeFocus.mock.calls[0]?.[0]
    mockRequestNativeFocus.mockClear()

    await act(async () => {
      fireEvent(screen.getByTestId('chrome-menu'), 'focus')
    })
    await fireTVEvent({ eventKeyAction: 1, eventType: 'down' })

    expect(mockRequestNativeFocus).toHaveBeenCalledTimes(1)
    expect(mockRequestNativeFocus.mock.calls[0]?.[0]).toBeTruthy()
    if (containerFocusNode !== undefined)
      expect(mockRequestNativeFocus.mock.calls[0]?.[0]).toBe(containerFocusNode)

    await act(async () => {
      containerNode.props.onFocus?.()
    })
    expect(screen.root?.queryAll(node => node.props.testID === FOCUS_RING_TEST_ID)).toHaveLength(1)
  })

  test('scrolls back to the top on exit while focus returns to the container', async () => {
    const scrollSpy = jest.spyOn(FlatList.prototype, 'scrollToOffset')
    await renderList()
    const list = await fireListLayout()
    const containerNode = findFocusContainer(list)
    const ctx = getSharedTestCtx()
    const model = ctx.get(inlineListFocusAtom)
    if (!model) throw new Error(MODEL_MISSING)

    await act(async () => {
      model.enter(ctx)
    })
    await act(async () => {
      model.trackFocusedOrdinal(ctx, 4)
    })
    await act(async () => {
      model.exit(ctx)
    })

    expect(scrollSpy).toHaveBeenCalledWith({ animated: false, offset: 0 })
    expect(ctx.get(model.containerFocusRequestAtom)).toBe(true)
    await act(async () => {
      containerNode.props.onFocus?.()
    })
    expect(screen.root?.queryAll(node => node.props.testID === FOCUS_RING_TEST_ID)).toHaveLength(1)
  })

  test('re-entering from the container resumes the last focused sermon', async () => {
    await renderList()
    const list = await fireListLayout()
    const containerNode = findFocusContainer(list)
    const ctx = getSharedTestCtx()
    const model = ctx.get(inlineListFocusAtom)
    if (!model) throw new Error(MODEL_MISSING)

    await act(async () => {
      model.enter(ctx)
    })
    await act(async () => {
      model.trackFocusedOrdinal(ctx, 4)
    })
    await act(async () => {
      model.exit(ctx)
    })
    await act(async () => {
      containerNode.props.onPressIn?.()
      containerNode.props.onPressOut?.()
    })

    expect(ctx.get(model.enteredAtom)).toBe(true)
    expect(ctx.get(model.focusRequestAtom)).toBe(4)
  })

  test('forgets the last focused row when the sheet closes', async () => {
    await renderList()
    const ctx = getSharedTestCtx()
    const model = ctx.get(inlineListFocusAtom)
    if (!model) throw new Error(MODEL_MISSING)

    await act(async () => {
      model.enter(ctx, 4)
    })
    expect(ctx.get(model.lastFocusedAtom)).toBe(4)

    await act(async () => {
      showPlaylistAtom(ctx, false)
    })

    expect(ctx.get(model.lastFocusedAtom)).toBeNull()
  })
})

const MENU_TAG = 88
const HEADER_ESCAPE_TAG = 999

const MenuSlotProbe = ({ active }: { active: boolean }) => {
  const register = useFocusTargetRegistration('sheetMenu')

  useEffect(() => {
    if (!active) return
    register({ id: MENU_TAG } as never)

    return () => register(null)
  }, [active, register])

  return null
}

const HeaderEscapeProbe = () => {
  const register = useHeaderFocusEscape('end')

  useEffect(() => {
    register({ id: HEADER_ESCAPE_TAG } as never)

    return () => register(null)
  }, [register])

  return null
}

describe('<PlaylistInlineList> sheet container Up chain', () => {
  let restoreIsTV: ReturnType<typeof jest.spyOn>
  let restorePlatform: ReturnType<typeof jest.replaceProperty>

  beforeEach(() => {
    jest.clearAllMocks()
    showPlaylistAtom(getSharedTestCtx(), true)
    isKeyboardFocusAtom(getSharedTestCtx(), false)
    restoreIsTV = jest.spyOn(Platform, 'isTV', 'get').mockReturnValue(true)
    restorePlatform = jest.replaceProperty(Platform, 'OS', 'android')
  })

  afterEach(() => {
    mockUseTVEventHandler.mockClear()
    restoreIsTV.mockRestore()
    restorePlatform.restore()
  })

  test('routes container Up to the registered sheet menu and never to the header escape', async () => {
    await renderWithProviders(
      <ListHarness
        playlist={PLAYLIST}
        listHeader={<MenuSlotProbe active />}
        stickyHeader={
          <>
            <HeaderEscapeProbe />
            <Text>{STICKY_HEADER_TEXT}</Text>
          </>
        }
      />,
    )
    const list = await fireListLayout()
    const containerNode = findFocusContainer(list)

    expect(containerNode.props.nextFocusUp).toBe(MENU_TAG)
    expect(containerNode.props.nextFocusUp).not.toBe(HEADER_ESCAPE_TAG)
  })

  test('resolves the sheet menu slot after it registers slightly later than the focus claim', async () => {
    const { rerender } = await renderWithProviders(
      <ListHarness
        playlist={PLAYLIST}
        stickyHeader={<HeaderEscapeProbe />}
        listHeader={<MenuSlotProbe active={false} />}
      />,
    )
    const list = await fireListLayout()
    const containerNode = findFocusContainer(list)
    expect(containerNode.props.nextFocusUp).toBeUndefined()

    await act(async () => {
      rerender(
        <ListHarness
          playlist={PLAYLIST}
          stickyHeader={<HeaderEscapeProbe />}
          listHeader={<MenuSlotProbe active />}
        />,
      )
    })

    const updated = findFocusContainer(list)
    expect(updated.props.nextFocusUp).toBe(MENU_TAG)
  })

  test('redirects a hardware Up when the sheet menu registers after the focus claim', async () => {
    const { rerender } = await renderWithProviders(
      <ListHarness
        playlist={PLAYLIST}
        stickyHeader={<HeaderEscapeProbe />}
        listHeader={<MenuSlotProbe active={false} />}
      />,
    )
    const list = await fireListLayout()
    const containerNode = findFocusContainer(list)
    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 20))
    })
    await act(async () => {
      containerNode.props.onFocus?.({ nativeEvent: { target: 77 } })
    })
    await act(async () => {
      rerender(
        <ListHarness
          playlist={PLAYLIST}
          stickyHeader={<HeaderEscapeProbe />}
          listHeader={<MenuSlotProbe active />}
        />,
      )
    })
    mockRequestNativeFocus.mockClear()

    await fireTVEvent({ eventKeyAction: 1, eventType: 'up' })

    expect(mockRequestNativeFocus).toHaveBeenCalledTimes(1)
    expect(mockRequestNativeFocus.mock.calls[0]?.[0]?.id).toBe(MENU_TAG)
  })

  test('leaves the native Up route alone when the sheet menu is already registered', async () => {
    await renderWithProviders(
      <ListHarness
        playlist={PLAYLIST}
        stickyHeader={<HeaderEscapeProbe />}
        listHeader={<MenuSlotProbe active />}
      />,
    )
    const list = await fireListLayout()
    const containerNode = findFocusContainer(list)
    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 20))
    })
    await act(async () => {
      containerNode.props.onFocus?.({ nativeEvent: { target: 77 } })
    })
    mockRequestNativeFocus.mockClear()

    await fireTVEvent({ eventKeyAction: 1, eventType: 'up' })

    expect(mockRequestNativeFocus).not.toHaveBeenCalled()
  })
})

describe('<PlaylistInlineList> scrollbar visibility', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    showPlaylistAtom(getSharedTestCtx(), true)
    isKeyboardFocusAtom(getSharedTestCtx(), false)
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  test('hides the native scrollbar while the queue is closed or in flight', async () => {
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'ios')
    try {
      const view = await renderWithProviders(
        <ListHarness isOpen={false} playlist={PLAYLIST} isListSettled={false} />,
      )

      expect(getScrollView()?.props.showsVerticalScrollIndicator).toBe(false)
      expect(getScrollView()?.props.indicatorStyle).toBe('white')

      await view.rerender(<ListHarness isOpen playlist={PLAYLIST} isListSettled={false} />)

      expect(getScrollView()?.props.showsVerticalScrollIndicator).toBe(false)
    } finally {
      restorePlatform.restore()
    }
  })

  test('shows a white native scrollbar once the queue is open and settled', async () => {
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'ios')
    try {
      await renderWithProviders(<ListHarness isOpen isListSettled playlist={PLAYLIST} />)

      expect(getScrollView()?.props.showsVerticalScrollIndicator).toBe(true)
      expect(getScrollView()?.props.indicatorStyle).toBe('white')
    } finally {
      restorePlatform.restore()
    }
  })

  test('uses the native Android indicator with a white thumb tint only while open and settled', async () => {
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'android')
    try {
      const view = await renderWithProviders(
        <ListHarness isListSettled isOpen={false} playlist={PLAYLIST} />,
      )

      expect(getScrollView()?.props.showsVerticalScrollIndicator).toBe(false)
      expect(mockSetVerticalScrollThumbColor).not.toHaveBeenCalledWith(expect.any(Number), -1)

      await view.rerender(<ListHarness isOpen playlist={PLAYLIST} isListSettled={false} />)
      expect(getScrollView()?.props.showsVerticalScrollIndicator).toBe(false)
      expect(mockSetVerticalScrollThumbColor).not.toHaveBeenCalledWith(expect.any(Number), -1)

      mockSetVerticalScrollThumbColor.mockClear()
      await view.rerender(<ListHarness isOpen isListSettled playlist={PLAYLIST} />)
      expect(getScrollView()?.props.showsVerticalScrollIndicator).toBe(true)
      expect(getScrollView()?.props.indicatorStyle).toBe('white')
      expect(mockSetVerticalScrollThumbColor).toHaveBeenCalledWith(expect.any(Number), -1)

      mockSetVerticalScrollThumbColor.mockClear()
      await view.rerender(<ListHarness isListSettled isOpen={false} playlist={PLAYLIST} />)
      expect(getScrollView()?.props.showsVerticalScrollIndicator).toBe(false)
      expect(mockSetVerticalScrollThumbColor).toHaveBeenLastCalledWith(expect.any(Number), null)
    } finally {
      restorePlatform.restore()
    }
  })
})
