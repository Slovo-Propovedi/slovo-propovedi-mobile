import { act, fireEvent, screen, waitFor } from '@testing-library/react-native'
import {
  Text as MockText,
  Platform,
  type StyleProp,
  StyleSheet,
  type ViewStyle,
} from 'react-native'
import { type SermonData } from 'entities/sermon'
import { mockMeasureInWindow } from 'shared/mocks/measure'
import { renderWithProviders } from 'shared/mocks/renderWithProviders'
import { LIST_ROW_TINT_TEST_ID } from 'shared/ui'
import { INDENTS } from 'shared/ui/theme'
import { type TrackCacheState } from './trackCacheState'
import { TracksListItem } from './TracksListItem'
import { type TrackListMenuControls } from './types'

const mockToggleFavorite = jest.fn()

let mockHasFinePointer = false

jest.mock('entities/playlist/@x/track-list', () => ({
  useFavoriteSermon: () => ({ isFavorite: false, toggleFavorite: mockToggleFavorite }),
}))

jest.mock('shared/lib/hooks/useHasFinePointer', () => ({
  useHasFinePointer: () => mockHasFinePointer,
}))

// The TV remote key arrives through the native TV event emitter; mock the hook
// so tests can drive the remote MENU event directly.
jest.mock('react-native/Libraries/Components/TV/useTVEventHandler', () => ({
  __esModule: true,
  default: jest.fn(),
}))

const createCacheState = (overrides: Partial<TrackCacheState> = {}): TrackCacheState => ({
  isCached: false,
  isCacheDisabled: false,
  isDownloading: false,
  isQueued: false,
  isSermonCachingEnabled: true,
  progressValue: -1,
  toggleCache: jest.fn(),
  visualState: 'cloud',
  ...overrides,
})

jest.mock('@expo/vector-icons', () => ({
  Ionicons: (props: { name: string }) => (
    <MockText testID={`icon-${props.name}`}>{props.name}</MockText>
  ),
  MaterialCommunityIcons: (props: { name: string }) => (
    <MockText testID={`icon-${props.name}`}>{props.name}</MockText>
  ),
}))

let mockLastMenuAnchor: { height: number; width: number; x: number; y: number } | null = null
let mockLastAnchorContentInset: number | undefined = undefined
let mockLastCacheDisabled: boolean | undefined = undefined
let mockLastSermonCachingEnabled: boolean | undefined = undefined
let mockLastReturnFocusRef: { current: unknown } | undefined = undefined

interface MockCoverProps {
  blurhash?: null | string
  imageHeight?: null | number
  imageWidth?: null | number
  uri?: null | string
}
const mockCoverProps: MockCoverProps[] = []

jest.mock('shared/ui/cover-image', () => {
  const React = jest.requireActual('react')
  const { View } = jest.requireActual('react-native')
  const CoverImage = (props: MockCoverProps) => {
    mockCoverProps.push(props)
    return React.createElement(View, { testID: 'cover-image' })
  }

  return { CoverImage }
})

jest.mock('./TracksListItemContextMenu', () => ({
  TracksListItemContextMenu: (props: {
    anchor: { height: number; width: number; x: number; y: number } | null
    anchorContentInset?: number
    isCacheDisabled?: boolean
    isMenuOpen: boolean
    isSermonCachingEnabled: boolean
    returnFocusRef?: { current: unknown }
  }) => {
    mockLastMenuAnchor = props.anchor
    mockLastAnchorContentInset = props.anchorContentInset
    mockLastCacheDisabled = props.isCacheDisabled
    mockLastSermonCachingEnabled = props.isSermonCachingEnabled
    mockLastReturnFocusRef = props.returnFocusRef
    if (!props.isMenuOpen) return null
    return <MockText testID='context-menu-visible'>Menu is open</MockText>
  },
}))

jest.mock('shared/ui/progress-bar/ProgressBar', () => {
  const { View: RNView } = jest.requireActual('react-native')
  return {
    ProgressBar: (props: { progress: number }) => (
      <RNView
        testID='progress-bar'
        accessibilityLabel={`${Math.round(props.progress * 100)}% progress`}
      />
    ),
  }
})

const CONTEXT_MENU_TEST_ID = 'context-menu-visible'
const DOTS_BUTTON_LABEL = 'Меню трека'
const FAVORITE_BUTTON_LABEL = 'Добавить в избранное'
const PROGRESS_BAR_TEST_ID = 'progress-bar'
const AUDIO_URL = 'https://example.com/audio.mp3'
const TEST_SUBTITLE = 'Test Subtitle'
const TEST_TITLE = 'Test Title'
const ORIGINAL_PLATFORM = Platform.OS

const SERMON: SermonData = {
  artist: 'Author',
  artwork: null,
  audioUrl: AUDIO_URL,
  id: 'sermon-1',
  title: TEST_TITLE,
}

const COVERED_SERMON: SermonData = {
  ...SERMON,
  artwork: 'https://example.com/sermon.jpg',
  cover: {
    blurhash: 'sermon-blurhash',
    bottomColor: null,
    imageHeight: 1200,
    imageWidth: 800,
    primaryColor: null,
  },
}

// Fixed geometry returned by the mocked View.prototype.measureInWindow
const MOCK_MEASURE_WINDOW_X = 200
const MOCK_MEASURE_WINDOW_Y = 300
const MOCK_MEASURE_WIDTH = 36
const MOCK_MEASURE_HEIGHT = 36

const defaultProps = {
  isPlaying: false,
  onPress: jest.fn(),
  title: TEST_TITLE,
}

const renderItem = async (props?: Partial<React.ComponentProps<typeof TracksListItem>>) =>
  renderWithProviders(
    <TracksListItem {...defaultProps} cacheState={createCacheState()} {...props} />,
  )

interface TVRemoteEventLike {
  eventKeyAction?: number
  eventType: string
}

// Android encodes a remote key press as an Android KeyEvent action: ACTION_UP = 1.
const TV_KEY_ACTION_UP = 1
const fireTVMenuKey = async () => {
  const handler = (
    jest.requireMock('react-native/Libraries/Components/TV/useTVEventHandler') as {
      default: jest.Mock<void, [(event: TVRemoteEventLike) => void]>
    }
  ).default.mock.calls.at(-1)?.[0]

  if (!handler) throw new Error('useTVEventHandler was not called')

  await act(async () => {
    handler({ eventKeyAction: TV_KEY_ACTION_UP, eventType: 'menu' })
  })
}

describe('<TracksListItem>', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockHasFinePointer = false
    mockCoverProps.length = 0
    mockLastMenuAnchor = null
    mockLastCacheDisabled = undefined
    mockLastSermonCachingEnabled = undefined
    mockLastReturnFocusRef = undefined
    // In Jest, host-component measureInWindow never fires its callback, so the
    // menu would never receive a position. Mock the measurement with fixed geometry.
    mockMeasureInWindow({
      height: MOCK_MEASURE_HEIGHT,
      width: MOCK_MEASURE_WIDTH,
      x: MOCK_MEASURE_WINDOW_X,
      y: MOCK_MEASURE_WINDOW_Y,
    })
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  test('renders the title text', async () => {
    await renderItem()

    expect(screen.getAllByText(TEST_TITLE)[0]).toBeTruthy()
  })

  test('renders subtitle text when subtitle prop is provided', async () => {
    await renderItem({ subtitle: TEST_SUBTITLE })

    expect(screen.getByText(TEST_SUBTITLE)).toBeTruthy()
  })

  test('does not render subtitle when subtitle prop is omitted', async () => {
    await renderItem()

    expect(screen.queryByText(TEST_SUBTITLE)).toBeNull()
  })

  test('pressing the main item calls onPress', async () => {
    const mockOnPress = jest.fn()
    await renderItem({ onPress: mockOnPress })

    fireEvent.press(screen.getByRole('button', { name: new RegExp(TEST_TITLE) }))

    expect(mockOnPress).toHaveBeenCalledTimes(1)
  })

  test('pressing dots button opens context menu when audioUrl is provided', async () => {
    await renderItem({ audioUrl: AUDIO_URL })

    expect(screen.queryByTestId(CONTEXT_MENU_TEST_ID)).toBeNull()

    fireEvent.press(screen.getByRole('button', { name: DOTS_BUTTON_LABEL }))

    await waitFor(() => {
      expect(screen.getByTestId(CONTEXT_MENU_TEST_ID)).toBeTruthy()
    })
  })

  test('anchors context menu to the dots button using measured geometry', async () => {
    await renderItem({ audioUrl: AUDIO_URL })

    fireEvent.press(screen.getByRole('button', { name: DOTS_BUTTON_LABEL }))

    await waitFor(() => {
      expect(mockLastMenuAnchor).toEqual({
        height: MOCK_MEASURE_HEIGHT,
        width: MOCK_MEASURE_WIDTH,
        x: MOCK_MEASURE_WINDOW_X,
        y: MOCK_MEASURE_WINDOW_Y,
      })
    })
  })

  test('passes the default row dots glyph inset to the context menu', async () => {
    await renderItem({ audioUrl: AUDIO_URL })

    fireEvent.press(screen.getByRole('button', { name: DOTS_BUTTON_LABEL }))

    await waitFor(() => {
      // 20px MCI dots centred in the 48px touch target + 85/512 em right bearing.
      expect(mockLastAnchorContentInset).toBeCloseTo(17.3203125, 6)
    })
  })

  test('passes the playlist row dots glyph inset to the context menu', async () => {
    await renderItem({ audioUrl: AUDIO_URL, textColor: '#ffffff', variant: 'playlist' })

    fireEvent.press(screen.getByRole('button', { name: DOTS_BUTTON_LABEL }))

    await waitFor(() => {
      // 26px playlist dots centred in the 48px touch target + right bearing.
      expect(mockLastAnchorContentInset).toBeCloseTo(15.31640625, 6)
    })
  })

  test('pressing dots button does NOT open menu when audioUrl is empty', async () => {
    await renderItem()

    fireEvent.press(screen.getByRole('button', { name: DOTS_BUTTON_LABEL }))

    expect(screen.queryByTestId(CONTEXT_MENU_TEST_ID)).toBeNull()
  })

  test('hands the dropdown open/close controls to bindMenuOpener', async () => {
    const bindMenuOpener = jest.fn<void, [TrackListMenuControls]>()
    await renderItem({ audioUrl: AUDIO_URL, bindMenuOpener })

    await waitFor(() => expect(bindMenuOpener).toHaveBeenCalled())

    const controls = bindMenuOpener.mock.calls.at(-1)?.[0]
    expect(typeof controls?.close).toBe('function')
    expect(typeof controls?.open).toBe('function')
  })

  test('opening through the handed controls opens the context menu', async () => {
    const bindMenuOpener = jest.fn<void, [TrackListMenuControls]>()
    await renderItem({ audioUrl: AUDIO_URL, bindMenuOpener })

    expect(screen.queryByTestId(CONTEXT_MENU_TEST_ID)).toBeNull()

    await act(async () => {
      bindMenuOpener.mock.calls.at(-1)?.[0].open()
    })

    await waitFor(() => expect(screen.getByTestId(CONTEXT_MENU_TEST_ID)).toBeTruthy())
  })

  test('passes isCacheDisabled from cacheState to context menu when offline and uncached', async () => {
    await renderItem({
      audioUrl: AUDIO_URL,
      cacheState: createCacheState({ isCacheDisabled: true }),
    })

    fireEvent.press(screen.getByRole('button', { name: DOTS_BUTTON_LABEL }))

    await waitFor(() => {
      expect(screen.getByTestId(CONTEXT_MENU_TEST_ID)).toBeTruthy()
    })

    expect(mockLastCacheDisabled).toBe(true)
  })

  test('passes isSermonCachingEnabled from cacheState to context menu', async () => {
    await renderItem({
      audioUrl: AUDIO_URL,
      cacheState: createCacheState({ isSermonCachingEnabled: false }),
    })

    fireEvent.press(screen.getByRole('button', { name: DOTS_BUTTON_LABEL }))

    await waitFor(() => {
      expect(screen.getByTestId(CONTEXT_MENU_TEST_ID)).toBeTruthy()
    })

    expect(mockLastSermonCachingEnabled).toBe(false)
  })

  test('renders ProgressBar when progress is greater than 0', async () => {
    await renderItem({ progress: 0.5 })

    expect(screen.getByTestId(PROGRESS_BAR_TEST_ID)).toBeTruthy()
  })

  test('keeps the progress bar inset by the row gutter inside the full-bleed row', async () => {
    await renderItem({ progress: 0.5, rowGutter: 24 })

    const progress = screen.getByTestId(PROGRESS_BAR_TEST_ID)
    const hostStyle = StyleSheet.flatten(
      (progress.parent as { props: { style?: StyleProp<ViewStyle> } } | null)?.props.style,
    )

    expect(hostStyle).toMatchObject({ left: 24, right: 24 })
  })

  test('does not render ProgressBar when progress is undefined', async () => {
    await renderItem()

    expect(screen.queryByTestId(PROGRESS_BAR_TEST_ID)).toBeNull()
  })

  test('does not render ProgressBar when progress is 0', async () => {
    await renderItem({ progress: 0 })

    expect(screen.queryByTestId(PROGRESS_BAR_TEST_ID)).toBeNull()
  })

  test('renders the downloading progress bar from the cacheState prop', async () => {
    const { container } = await renderItem({
      audioUrl: AUDIO_URL,
      cacheState: createCacheState({
        isDownloading: true,
        progressValue: 0.5,
        visualState: 'downloading',
      }),
    })

    const downloadBars = container.queryAll(node => node.props.style?.height === 3)
    expect(downloadBars.length).toBeGreaterThan(0)
  })

  test('keeps the row full-bleed with the compact content inset', async () => {
    await renderItem()

    const row = screen.getByRole('button', { name: new RegExp(TEST_TITLE) })
    expect(row).toHaveStyle({ paddingHorizontal: INDENTS.high })
    expect(StyleSheet.flatten(row.props.style).marginHorizontal).toBeUndefined()
  })

  test('folds a wider row gutter into the full-bleed content inset', async () => {
    await renderItem({ rowGutter: 24 })

    // The gutter widens only the content inset: 24 + 12 = 36 = the field magnifier's edge.
    const row = screen.getByRole('button', { name: new RegExp(TEST_TITLE) })
    expect(row).toHaveStyle({ paddingHorizontal: INDENTS.high + INDENTS.middle })
    expect(StyleSheet.flatten(row.props.style).marginHorizontal).toBeUndefined()
  })

  test('lets a style override zero the row spacing without resizing the cover', async () => {
    await renderItem({ style: { marginHorizontal: 0, paddingHorizontal: 0 } })

    const row = screen.getByRole('button', { name: new RegExp(TEST_TITLE) })
    expect(row).toHaveStyle({ marginHorizontal: 0, paddingHorizontal: 0 })
    expect(screen.getByTestId('cover-image')).toBeTruthy()
  })

  test('keeps the full content inset when no style overrides it', async () => {
    await renderItem()

    expect(screen.getByRole('button', { name: new RegExp(TEST_TITLE) })).toHaveStyle({
      paddingHorizontal: INDENTS.high,
    })
  })

  test('renders the favorites heart when a sermon is provided', async () => {
    await renderItem({ sermon: SERMON })

    expect(screen.getByLabelText(FAVORITE_BUTTON_LABEL)).toBeTruthy()
  })

  test('keeps the favorites heart out of the D-pad focus chain on Android', async () => {
    jest.replaceProperty(Platform, 'OS', 'android')
    await renderItem({ sermon: SERMON })

    expect(screen.getByLabelText(FAVORITE_BUTTON_LABEL).props.focusable).toBe(false)
  })

  test('falls back to the sermon cover when the row shows the sermon artwork', async () => {
    await renderItem({ artwork: COVERED_SERMON.artwork, sermon: COVERED_SERMON })

    expect(mockCoverProps.at(-1)).toMatchObject({
      blurhash: 'sermon-blurhash',
      imageHeight: 1200,
      imageWidth: 800,
      uri: COVERED_SERMON.artwork,
    })
  })

  test('does not pair another artwork with the sermon cover placeholder', async () => {
    await renderItem({
      artwork: 'https://example.com/playlist.jpg',
      blurhash: null,
      sermon: COVERED_SERMON,
    })

    expect(mockCoverProps.at(-1)).toMatchObject({
      uri: 'https://example.com/playlist.jpg',
    })
    expect(mockCoverProps.at(-1)?.blurhash).toBeUndefined()
    expect(mockCoverProps.at(-1)?.imageWidth).toBeUndefined()
    expect(mockCoverProps.at(-1)?.imageHeight).toBeUndefined()
  })

  test('does not render the favorites heart without a sermon', async () => {
    await renderItem()

    expect(screen.queryByLabelText(FAVORITE_BUTTON_LABEL)).toBeNull()
  })

  test('pressing the favorites heart toggles favorites', async () => {
    await renderItem({ sermon: SERMON })

    fireEvent.press(screen.getByLabelText(FAVORITE_BUTTON_LABEL))

    expect(mockToggleFavorite).toHaveBeenCalledTimes(1)
  })

  test('wires the favorites heart as its own roving stop on web', async () => {
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    try {
      const heartOnFocus = jest.fn()
      await renderItem({
        listFocus: {
          highlighted: false,
          memberStops: [
            {
              focused: true,
              highlighted: true,
              onFocus: heartOnFocus,
              ref: jest.fn(),
              tabIndex: 0,
            },
            {
              focused: false,
              highlighted: false,
              onFocus: jest.fn(),
              ref: jest.fn(),
              tabIndex: -1,
            },
          ],
          tabIndex: -1,
        },
        sermon: SERMON,
      })

      const heart = screen.getByLabelText(FAVORITE_BUTTON_LABEL)
      expect(heart.props.tabIndex).toBe(0)
      await fireEvent(heart, 'focus')
      expect(heartOnFocus).toHaveBeenCalledTimes(1)
    } finally {
      restorePlatform.restore()
    }
  })

  test('opens the heart native stop only once the TV list is entered', async () => {
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'android')
    try {
      const heartFocus = jest.fn()
      const baseStop = {
        focused: false,
        highlighted: false,
        onFocus: heartFocus,
        ref: jest.fn(),
        tabIndex: -1 as const,
      }
      const { rerender } = await renderItem({
        listFocus: {
          highlighted: false,
          memberStops: [
            { ...baseStop, native: { focusable: false } },
            { ...baseStop, onFocus: jest.fn() },
          ],
          tabIndex: -1,
        },
        sermon: SERMON,
      })
      expect(screen.getByLabelText(FAVORITE_BUTTON_LABEL).props.focusable).toBe(false)

      await rerender(
        <TracksListItem
          {...defaultProps}
          sermon={SERMON}
          cacheState={createCacheState()}
          listFocus={{
            highlighted: false,
            memberStops: [
              {
                ...baseStop,
                native: {
                  focusable: true,
                  nextFocusDown: 301,
                  nextFocusLeft: 200,
                  nextFocusUp: 200,
                },
              },
              { ...baseStop, onFocus: jest.fn() },
            ],
            tabIndex: -1,
          }}
        />,
      )

      const heart = screen.getByLabelText(FAVORITE_BUTTON_LABEL)
      expect(heart.props.focusable).toBe(true)
      expect(heart.props.nextFocusLeft).toBe(200)
      expect(heart.props.nextFocusDown).toBe(301)
      await fireEvent(heart, 'focus')
      expect(heartFocus).toHaveBeenCalledTimes(1)
      fireEvent.press(heart)
      expect(mockToggleFavorite).toHaveBeenCalledTimes(1)
    } finally {
      restorePlatform.restore()
    }
  })

  test('uses the second member stop for the menu when the row carries a heart', async () => {
    await renderItem({
      listFocus: {
        highlighted: false,
        memberStops: [
          { focused: false, highlighted: false, onFocus: jest.fn(), ref: jest.fn(), tabIndex: 0 },
          { focused: true, highlighted: true, onFocus: jest.fn(), ref: jest.fn(), tabIndex: -1 },
        ],
        menuOnFocus: jest.fn(),
        menuTabIndex: 0,
        tabIndex: -1,
      },
      sermon: SERMON,
    })

    expect(screen.getByRole('button', { name: DOTS_BUTTON_LABEL }).props.tabIndex).toBe(-1)
  })

  test('fills the row while the default-variant menu is open', async () => {
    await renderItem({ audioUrl: AUDIO_URL })

    fireEvent.press(screen.getByRole('button', { name: DOTS_BUTTON_LABEL }))
    await waitFor(() => expect(screen.getByTestId(CONTEXT_MENU_TEST_ID)).toBeTruthy())

    const tint = screen.getByTestId(LIST_ROW_TINT_TEST_ID)
    expect(StyleSheet.flatten(tint.props.style).backgroundColor).toBeTruthy()
    expect(StyleSheet.flatten(tint.props.style)).toMatchObject({
      left: INDENTS.middle,
      right: INDENTS.middle,
    })
  })

  test('does not fill the row while the playlist-variant menu is open', async () => {
    await renderItem({ audioUrl: AUDIO_URL, textColor: '#ffffff', variant: 'playlist' })

    fireEvent.press(screen.getByRole('button', { name: DOTS_BUTTON_LABEL }))
    await waitFor(() => expect(screen.getByTestId(CONTEXT_MENU_TEST_ID)).toBeTruthy())

    expect(screen.queryByTestId(LIST_ROW_TINT_TEST_ID)).toBeNull()
  })

  test('drops the favorites heart from the playlist variant', async () => {
    await renderItem({ sermon: SERMON, textColor: '#ffffff', variant: 'playlist' })

    expect(screen.queryByLabelText(FAVORITE_BUTTON_LABEL)).toBeNull()
  })

  describe('context menu gesture', () => {
    test('desktop web: right-click opens the context menu and suppresses the browser menu', async () => {
      mockHasFinePointer = true
      Platform.OS = 'web'

      try {
        await renderItem({ audioUrl: AUDIO_URL })

        expect(screen.queryByTestId(CONTEXT_MENU_TEST_ID)).toBeNull()

        const browserMenuEvent = { preventDefault: jest.fn() }
        await fireEvent(screen.getAllByText(TEST_TITLE)[0], 'contextMenu', browserMenuEvent)

        await waitFor(() => {
          expect(screen.getByTestId(CONTEXT_MENU_TEST_ID)).toBeTruthy()
        })
        expect(browserMenuEvent.preventDefault).toHaveBeenCalledTimes(1)
        expect(mockLastMenuAnchor).toEqual({
          height: MOCK_MEASURE_HEIGHT,
          width: MOCK_MEASURE_WIDTH,
          x: MOCK_MEASURE_WINDOW_X,
          y: MOCK_MEASURE_WINDOW_Y,
        })
      } finally {
        Platform.OS = ORIGINAL_PLATFORM
      }
    })

    test('desktop web: long-press does not open the context menu', async () => {
      mockHasFinePointer = true
      Platform.OS = 'web'

      try {
        await renderItem({ audioUrl: AUDIO_URL })

        await fireEvent(screen.getAllByText(TEST_TITLE)[0], 'longPress')

        expect(screen.queryByTestId(CONTEXT_MENU_TEST_ID)).toBeNull()
      } finally {
        Platform.OS = ORIGINAL_PLATFORM
      }
    })

    test('native: the browser context-menu prop is not bound to the row', async () => {
      // A fine pointer makes the hook bind onContextMenu, but the web-only gate in
      // PressableButton must drop it from the rendered tree on native. Asserted on
      // the host tree: RNTL's fireEvent also matches composite props, so it can
      // reach the PressableButton argument even when the gate has dropped it.
      mockHasFinePointer = true

      await renderItem({ audioUrl: AUDIO_URL })

      const rowsWithContextMenu = screen.container.queryAll(
        instance => typeof instance.props.onContextMenu === 'function',
      )

      expect(rowsWithContextMenu).toHaveLength(0)
    })

    test('touch: long-press opens the context menu', async () => {
      await renderItem({ audioUrl: AUDIO_URL })

      expect(screen.queryByTestId(CONTEXT_MENU_TEST_ID)).toBeNull()

      await fireEvent(screen.getAllByText(TEST_TITLE)[0], 'longPress')

      await waitFor(() => {
        expect(screen.getByTestId(CONTEXT_MENU_TEST_ID)).toBeTruthy()
      })
    })
  })

  describe('TV remote MENU key', () => {
    test('hands the closed menu the trigger ref to restore focus to', async () => {
      await renderItem({ audioUrl: AUDIO_URL })

      expect(mockLastReturnFocusRef).toBeDefined()
      expect(mockLastReturnFocusRef?.current).toBeTruthy()
    })

    test('opens the context menu on the D-pad-focused row', async () => {
      jest.replaceProperty(Platform, 'OS', 'android')
      await renderItem({
        audioUrl: AUDIO_URL,
        listFocus: { focused: true, highlighted: true, native: { focusable: true }, tabIndex: -1 },
      })

      expect(screen.queryByTestId(CONTEXT_MENU_TEST_ID)).toBeNull()

      await fireTVMenuKey()

      await waitFor(() => expect(screen.getByTestId(CONTEXT_MENU_TEST_ID)).toBeTruthy())
    })

    test('opens the context menu from the focus model even when the modality highlight is off', async () => {
      jest.replaceProperty(Platform, 'OS', 'android')
      await renderItem({
        audioUrl: AUDIO_URL,
        listFocus: { focused: true, highlighted: false, native: { focusable: true }, tabIndex: -1 },
      })

      await fireTVMenuKey()

      await waitFor(() => expect(screen.getByTestId(CONTEXT_MENU_TEST_ID)).toBeTruthy())
    })

    test('ignores MENU when the row is not the focused one', async () => {
      jest.replaceProperty(Platform, 'OS', 'android')
      await renderItem({
        audioUrl: AUDIO_URL,
        listFocus: {
          focused: false,
          highlighted: false,
          native: { focusable: true },
          tabIndex: -1,
        },
      })

      await fireTVMenuKey()

      expect(screen.queryByTestId(CONTEXT_MENU_TEST_ID)).toBeNull()
    })

    test('ignores MENU on a row without a list focus gate', async () => {
      jest.replaceProperty(Platform, 'OS', 'android')
      await renderItem({ audioUrl: AUDIO_URL })

      await fireTVMenuKey()

      expect(screen.queryByTestId(CONTEXT_MENU_TEST_ID)).toBeNull()
    })
  })

  describe('list focus gating', () => {
    const getRow = () => screen.getByRole('button', { name: new RegExp(TEST_TITLE) })
    const getMenuTrigger = () => screen.getByRole('button', { name: DOTS_BUTTON_LABEL })

    test('without the listFocus prop keeps the default tab semantics and flat fill', async () => {
      await renderItem()

      expect(getRow().props.tabIndex).toBeUndefined()
      expect(getMenuTrigger().props.tabIndex).toBeUndefined()
      expect(screen.queryByTestId(LIST_ROW_TINT_TEST_ID)).toBeNull()
    })

    test('applies the roving tab stop and the highlight from listFocus', async () => {
      await renderItem({ listFocus: { highlighted: true, tabIndex: 0 } })

      expect(getRow().props.tabIndex).toBe(0)
      const tintStyle = StyleSheet.flatten(screen.getByTestId(LIST_ROW_TINT_TEST_ID).props.style)
      expect(tintStyle.backgroundColor).toBeTruthy()
      expect(tintStyle).toMatchObject({ left: INDENTS.middle, right: INDENTS.middle })
    })

    test('keeps a gated row flat while it is not the roved element', async () => {
      await renderItem({ listFocus: { highlighted: false, tabIndex: -1 } })

      expect(getRow().props.tabIndex).toBe(-1)
      expect(screen.queryByTestId(LIST_ROW_TINT_TEST_ID)).toBeNull()
    })

    test('roves the menu trigger independently of the row tab stop', async () => {
      await renderItem({ listFocus: { highlighted: true, menuTabIndex: 0, tabIndex: -1 } })

      expect(getRow().props.tabIndex).toBe(-1)
      expect(getMenuTrigger().props.tabIndex).toBe(0)
    })

    test('falls back to the row tab stop for the menu when no menuTabIndex is given', async () => {
      await renderItem({ listFocus: { highlighted: false, tabIndex: 0 } })

      expect(getMenuTrigger().props.tabIndex).toBe(0)
    })

    test('keeps the row and its menu unfocusable while the TV list is closed', async () => {
      await renderItem({
        listFocus: {
          highlighted: false,
          native: { focusable: false },
          nativeMenu: { focusable: false },
          tabIndex: -1,
        },
      })

      expect(getRow().props.focusable).toBe(false)
      expect(getMenuTrigger().props.focusable).toBe(false)
    })

    test('opens the row and its menu once the TV list is entered', async () => {
      await renderItem({
        listFocus: {
          highlighted: false,
          native: { focusable: true },
          nativeMenu: { focusable: true },
          tabIndex: -1,
        },
      })

      expect(getRow().props.focusable).toBe(true)
      expect(getMenuTrigger().props.focusable).toBe(true)
    })

    test('requests native TV focus for the entry row only', async () => {
      await renderItem({
        listFocus: {
          highlighted: false,
          native: { focusable: true, hasTVPreferredFocus: true },
          tabIndex: -1,
        },
      })

      expect(getRow().props.hasTVPreferredFocus).toBe(true)
    })

    test('records the menu ordinal when the trigger gains native focus', async () => {
      const menuOnFocus = jest.fn()
      await renderItem({
        listFocus: {
          highlighted: false,
          native: { focusable: true },
          nativeMenu: { focusable: true, onFocus: menuOnFocus },
          tabIndex: -1,
        },
      })

      await fireEvent(getMenuTrigger(), 'focus')

      expect(menuOnFocus).toHaveBeenCalledTimes(1)
    })

    test('fires the native row focus handler the gate records the ordinal with', async () => {
      const rowOnFocus = jest.fn()
      await renderItem({
        listFocus: {
          highlighted: false,
          native: { focusable: true, onFocus: rowOnFocus },
          tabIndex: -1,
        },
      })

      await fireEvent(getRow(), 'focus')

      expect(rowOnFocus).toHaveBeenCalledTimes(1)
    })

    test('forwards native nextFocus routes to the row and its menu stop', async () => {
      await renderItem({
        listFocus: {
          highlighted: false,
          native: { focusable: true, nextFocusDown: 201, nextFocusRight: 201 },
          nativeMenu: { focusable: true, nextFocusDown: 202, nextFocusLeft: 200 },
          tabIndex: -1,
        },
      })

      expect(getRow().props.nextFocusDown).toBe(201)
      expect(getRow().props.nextFocusRight).toBe(201)
      expect(getMenuTrigger().props.nextFocusDown).toBe(202)
      expect(getMenuTrigger().props.nextFocusLeft).toBe(200)
    })

    test('re-anchors the rove when the menu trigger gains web focus', async () => {
      const menuOnFocus = jest.fn()
      await renderItem({ listFocus: { highlighted: false, menuOnFocus, tabIndex: -1 } })

      await fireEvent(getMenuTrigger(), 'focus')

      expect(menuOnFocus).toHaveBeenCalledTimes(1)
    })

    test('suppresses the UA outline on a gated web row', async () => {
      jest.replaceProperty(Platform, 'OS', 'web')
      await renderItem({ listFocus: { highlighted: false, tabIndex: -1 } })

      expect(StyleSheet.flatten(getRow().props.style)).toMatchObject({ outlineStyle: 'none' })
    })

    test('suppresses the UA outline on an ungated web row too (shared focus ring owns it)', async () => {
      jest.replaceProperty(Platform, 'OS', 'web')
      await renderItem()

      // PressableButton draws the shared FocusRing and suppresses the browser
      // outline on every web control, gated or not.
      expect(StyleSheet.flatten(getRow().props.style)).toMatchObject({ outlineStyle: 'none' })
    })
  })
})
