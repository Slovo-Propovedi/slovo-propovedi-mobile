import { createCtx } from '@reatom/framework'
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react-native'
import { type ComponentProps, type ComponentRef, createRef, type ReactNode } from 'react'
import { Platform, StyleSheet, type TextStyle, type View } from 'react-native'
import { type GestureType } from 'react-native-gesture-handler'
import { type SharedValue } from 'react-native-reanimated'
import { onboardingTargetRectsAtom, onboardingTourAtom } from 'features/onboarding'
import { type PlaylistData } from 'entities/playlist'
import { type AudioPlayerData } from 'entities/sermon'
import { useDomArrowGroup } from 'shared/lib/arrow-group'
import { installFakePointerMedia } from 'shared/lib/testing'
import { mockMeasureInWindow } from 'shared/mocks/measure'
import { renderWithProviders } from 'shared/mocks/renderWithProviders'
import { BlurTargetProvider, getGlassBorder, getGlassFill, GLASS } from 'shared/ui'
import { registerBlurTarget, unregisterBlurTarget } from 'shared/ui/glass/blurTargets'
import { DarkTheme, FONT_SIZES, LightTheme } from 'shared/ui/theme'
import { MiniPlayer } from './MiniPlayer'
import {
  createMiniStyles,
  MINI_ARTWORK_SIZE,
  MINI_CONTENT_SIDE_INSET,
  MINI_EXPANDED_TRANSPORT_RIGHT_INSET,
  MINI_PLAY_HIT_SLOP,
} from './miniStyles'

jest.mock('expo-router', () => ({
  useIsFocused: () => true,
  useNavigation: () => ({ addListener: jest.fn() }),
  usePathname: () => '/listen',
}))

jest.mock('features/onboarding', () => {
  const actual = jest.requireActual('features/onboarding')
  const { Text } = jest.requireActual('react-native')

  return {
    ...actual,
    OnboardingTarget: ({ children, id }: { children?: ReactNode; id?: string }) =>
      id === 'player.mini-expand' ? (
        <>
          <Text>{`ONBOARDING_TARGET:${id}`}</Text>
          {children}
        </>
      ) : (
        <actual.OnboardingTarget id={id}>{children}</actual.OnboardingTarget>
      ),
  }
})

const mockIsWideLayout = { value: false }

jest.mock('shared/lib/arrow-group', () => {
  const actual = jest.requireActual('shared/lib/arrow-group')
  const useDomArrowGroupMock = jest.fn(() => ({
    containerProps: { onKeyDown: jest.fn() },
    containerRef: jest.fn(),
  }))

  return { ...actual, useDomArrowGroup: useDomArrowGroupMock }
})

const mockUseDomArrowGroup = useDomArrowGroup as jest.MockedFunction<typeof useDomArrowGroup>

const arrowGroupOptions = () => mockUseDomArrowGroup.mock.calls.at(-1)?.[0]

jest.mock('shared/ui/layout', () => {
  const actual = jest.requireActual('shared/ui/layout')

  return {
    ...actual,
    useIsWideLayout: () => mockIsWideLayout.value,
    useLayoutBaseWidth: () => 390,
  }
})

const WIDE_ROW_TEXT = 'wide controls row'

jest.mock('./MiniPlayerWideRow', () => {
  const { Text } = jest.requireActual('react-native')

  return { MiniPlayerWideRow: () => <Text>{WIDE_ROW_TEXT}</Text> }
})

// The mini player wires the title/subtitle marquee contract through MovingText;
// capturing its props is the cheapest honest check of that wiring (MarqueeText
// itself is covered by its own suite).
jest.mock('shared/ui', () => {
  const actual = jest.requireActual('shared/ui')
  const { Text } = jest.requireActual('react-native')
  const capturedMovingTextProps: Record<string, unknown>[] = []

  return {
    ...actual,
    __capturedMovingTextProps: capturedMovingTextProps,
    MovingText: (props: Record<string, unknown>) => {
      capturedMovingTextProps.push(props)

      return <Text>{String(props.text)}</Text>
    },
  }
})

const capturedMovingTextProps = (
  jest.requireMock('shared/ui') as { __capturedMovingTextProps: Record<string, unknown>[] }
).__capturedMovingTextProps

jest.mock('expo-blur', () => {
  const { View } = jest.requireActual('react-native')
  return { BlurView: (props: Record<string, unknown>) => <View {...props} /> }
})

jest.mock('@expo/vector-icons', () => {
  const { Text } = jest.requireActual('react-native')
  return {
    Entypo: (props: { name: string }) => <Text>{props.name}</Text>,
    Ionicons: (props: { name: string }) => <Text>{props.name}</Text>,
  }
})

// The hook under test (useDownloadProgressForUrl) imports these atoms directly from
// 'entities/player/lib/download-model'. The factory must reuse the ACTUAL atom instances
// via jest.requireActual — creating fresh atoms here would break identity, and the hook
// would subscribe to different atoms than the test writes to.
jest.mock('entities/player', () => {
  const {
    bufferedProgressStateAtom,
    downloadingAudioUrlAtom,
    downloadProgressAtom,
    isDownloadingAtom,
  } = jest.requireActual('entities/player/lib/download-model')
  const { PlayerControlButton } = jest.requireActual(
    'entities/player/ui/control-button/control-button',
  )
  const { PlayerControlButtonType } = jest.requireActual(
    'entities/player/ui/control-button/control-button.types',
  )
  const { BufferingIndicator } = jest.requireActual(
    'entities/player/ui/control-button/BufferingIndicator',
  )
  return {
    bufferedProgressStateAtom,
    BufferingIndicator,
    downloadingAudioUrlAtom,
    downloadProgressAtom,
    isDownloadingAtom,
    PlayerControlButton,
    PlayerControlButtonType,
  }
})

type MiniPlayerProps = ComponentProps<typeof MiniPlayer>

const AUDIO_URL = 'https://example.com/audio.mp3'
const ARTWORK_URL = 'https://example.com/artwork.jpg'
const APP_NAME = 'Слово.Проповеди'
const REFERENCE_TEXT = 'Бытие 1:5'
const PLAY_LABEL = 'Воспроизвести'
const EXPAND_PLAYER_LABEL = 'Развернуть плеер'
const PAUSE_LABEL = 'Пауза'
const PLAY_GLYPH = 'controller-play'
const SECTION_TITLE = 'Раздел'
const FINE_POINTER_QUERY = '(pointer: fine)'

const AUDIO: AudioPlayerData = {
  artist: 'Автор',
  artwork: ARTWORK_URL,
  audioUrl: AUDIO_URL,
  book: 'Бытие',
  chapter: 1,
  id: 'sermon-1',
  title: 'Первая проповедь',
  verse: 5,
}
// The row is exposed by its accessible name, which includes the track title.
const TITLE_NAME_PATTERN = new RegExp(AUDIO.title)

const PLAYLIST: PlaylistData = {
  artwork: null,
  description: 'Описание плейлиста',
  id: 'pl-1',
  sermons: [],
  title: 'Плейлист о вере',
}

const mockOnPlayPause = jest.fn().mockResolvedValue(undefined)
const mockOnPress = jest.fn()

const baseProps: MiniPlayerProps = {
  audio: AUDIO,
  barCollapsed: false,
  currentTheme: LightTheme,
  isLight: true,
  miniBarRestingStyle: {},
  miniBarStyle: {},
  miniPan: {} as GestureType,
  miniStyle: {},
  miniStyles: createMiniStyles(LightTheme),
  onPlayPause: mockOnPlayPause,
  onPress: mockOnPress,
  playing: false,
  playlist: null,
  progress: { value: 0 } as unknown as SharedValue<number>,
  showSpinner: false,
  tabBarHeight: 98,
}

const renderMiniPlayer = (overrides: Partial<MiniPlayerProps> = {}) =>
  renderWithProviders(<MiniPlayer {...baseProps} {...overrides} />)

describe('<MiniPlayer>', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    capturedMovingTextProps.length = 0
    mockIsWideLayout.value = false
  })

  const findFill = (color: string) =>
    screen.root?.queryAll(
      instance => StyleSheet.flatten(instance.props.style)?.backgroundColor === color,
    ) ?? []

  test('renders the pill as frosted glass over the page', async () => {
    await renderMiniPlayer()

    const blurs = screen.root?.queryAll(
      instance => instance.props.intensity === GLASS.blur.intensity,
    )

    expect(blurs).toHaveLength(1)
    // The fill is a layer ABOVE the blur: the native snapshot is opaque, so a
    // backgroundColor underneath it would never show through.
    expect(findFill(getGlassFill(true))).toHaveLength(1)
    expect(StyleSheet.flatten(blurs?.[0]?.props.style)?.backgroundColor).toBeUndefined()
    expect(
      screen.root?.queryAll(instance => {
        const flat = StyleSheet.flatten(instance.props.style)

        return flat?.borderColor === getGlassBorder(true) && flat?.borderWidth === 1
      }),
    ).toHaveLength(1)
    // The pill itself carries no shadow: the glass reads as floating without one.
    expect(
      screen.root?.queryAll(
        instance => StyleSheet.flatten(instance.props.style)?.boxShadow !== undefined,
      ),
    ).toHaveLength(0)
  })

  test('drops its own shadow while tucked under the search row', async () => {
    const { getByRole } = await renderMiniPlayer({ isTucked: true })

    const row = getByRole('button', { name: TITLE_NAME_PATTERN })

    // Nothing of the tucked pill may bleed a shadow around the search pill/✕.
    expect(StyleSheet.flatten(row.props.style)).toMatchObject({
      boxShadow: 'none',
      elevation: 0,
    })
  })

  test('does not paint a solid background over the pill glass', async () => {
    // The pill itself must stay background-free; any opaque fill here (or in the
    // layers below it) hides the BlurView backdrop and the pill reads as solid.
    const { getByRole } = await renderMiniPlayer()

    const pill = getByRole('button', { name: TITLE_NAME_PATTERN })

    expect(StyleSheet.flatten(pill.props.style)?.backgroundColor).toBeUndefined()
  })

  test('fades the glass shell from miniStyle without fading the pill content', async () => {
    await renderMiniPlayer({ miniStyle: { opacity: 0.4 } })

    const shell =
      screen.root?.queryAll(node => StyleSheet.flatten(node.props.style)?.opacity === 0.4)[0] ??
      null

    if (!shell) throw new Error('glass shell wrapper was not rendered')
    expect(within(shell).queryByText(AUDIO.title)).toBeNull()
    expect(screen.getByText(AUDIO.title)).toBeTruthy()
  })

  test('positions the pill in a natively centred column, not from a screen offset', async () => {
    await renderMiniPlayer({ miniBarRestingStyle: { right: 25, width: 340 } })

    // The host column is full-width (capped by the layout base), so Yoga — not
    // a JS-computed live-window inset — keeps the pill centred on a rotation.
    const columns =
      screen.root?.queryAll(
        instance => StyleSheet.flatten(instance.props.style)?.maxWidth === 390,
      ) ?? []

    expect(columns).toHaveLength(1)
    expect(StyleSheet.flatten(columns[0].props.style)).toMatchObject({
      height: '100%',
      width: '100%',
    })

    // The pill style carries only the insets inside that column: no `left`.
    const pillStyles =
      screen.root?.queryAll(instance => {
        const flat = StyleSheet.flatten(instance.props.style)

        return flat?.right === 25 && flat?.width === 340
      }) ?? []

    expect(pillStyles.length).toBeGreaterThan(0)
    expect(StyleSheet.flatten(pillStyles[0].props.style)?.left).toBeUndefined()
  })

  test('uses the dark glass recipe in the dark theme', async () => {
    await renderMiniPlayer({
      currentTheme: DarkTheme,
      isLight: false,
      miniStyles: createMiniStyles(DarkTheme),
    })

    const blurs = screen.root?.queryAll(
      instance => instance.props.intensity === GLASS.blur.intensity,
    )

    expect(blurs).toHaveLength(1)
    expect(findFill(getGlassFill(false))).toHaveLength(1)
    expect(StyleSheet.flatten(blurs?.[0]?.props.style)?.backgroundColor).toBeUndefined()
    expect(
      screen.root?.queryAll(instance => {
        const flat = StyleSheet.flatten(instance.props.style)

        return flat?.borderColor === getGlassBorder(false) && flat?.borderWidth === 1
      }),
    ).toHaveLength(1)
  })

  test('frosts the page the current route publishes', async () => {
    Object.defineProperty(Platform, 'OS', { configurable: true, value: 'android' })
    Object.defineProperty(Platform, 'Version', { configurable: true, value: 35 })
    const pageTarget = createRef<ComponentRef<typeof View>>()
    await act(async () => {
      registerBlurTarget('/listen', pageTarget)
    })

    try {
      await renderWithProviders(<MiniPlayer {...baseProps} />, {
        AdditionalWrapper: BlurTargetProvider,
      })

      const blur = screen.root?.queryAll(
        instance => instance.props.intensity === GLASS.blur.intensity,
      )[0]

      // The pill floats over the page, so it samples
      // the page target the route publishes.
      expect(blur?.props.blurTarget).toBe(pageTarget)
    } finally {
      await act(async () => {
        unregisterBlurTarget('/listen', pageTarget)
      })
      Object.defineProperty(Platform, 'OS', { configurable: true, value: 'ios' })
      Object.defineProperty(Platform, 'Version', { configurable: true, value: undefined })
    }
  })

  test('renders the track title and reserves the artwork slot without its own image', async () => {
    const { container, getAllByText, getByTestId } = await renderMiniPlayer()

    expect(getAllByText(AUDIO.title)[0]).toBeTruthy()
    // The single persistent cover layer owns the artwork across the mini →
    // fullscreen flight; the pill only reserves the slot geometry.
    expect(getByTestId('mini-artwork-slot')).toBeTruthy()
    const artwork = container.queryAll(node => node.props.source?.uri === ARTWORK_URL)
    expect(artwork).toHaveLength(0)
  })

  test('shows the sermon reference as the subtitle', async () => {
    const { getByText } = await renderMiniPlayer()

    expect(getByText(REFERENCE_TEXT)).toBeTruthy()
  })

  test('gives the title and subtitle one font size and color, with weight only on the title', async () => {
    await renderMiniPlayer()

    const titleStyle = StyleSheet.flatten(
      capturedMovingTextProps.find(props => props.text === AUDIO.title)?.style as TextStyle,
    )
    const subtitleStyle = StyleSheet.flatten(
      capturedMovingTextProps.find(props => props.text === REFERENCE_TEXT)?.style as TextStyle,
    )

    expect(titleStyle?.fontSize).toBe(subtitleStyle?.fontSize)
    // The lg step on the theme scale: both lines stay readable in the slimmer
    // 48dp pill, like Apple Music's mini text.
    expect(titleStyle?.fontSize).toBe(FONT_SIZES.lg)
    // Apple Music reads the two lines as one block: only the weight separates
    // them, so the subtitle must not drop to the muted color.
    expect(subtitleStyle?.color).toBe(titleStyle?.color)
    expect(titleStyle?.color).toBe(LightTheme.text)
    expect(titleStyle?.fontWeight).toBe('600')
    expect(subtitleStyle?.fontWeight).toBe('400')
  })

  test('fades both lines and slaves the subtitle marquee to the title cycle', async () => {
    await renderMiniPlayer()

    const titleRow = capturedMovingTextProps.find(props => props.text === AUDIO.title)
    const subtitleRow = capturedMovingTextProps.find(props => props.text === REFERENCE_TEXT)

    expect(titleRow).toMatchObject({ autoStart: true, fadeEdge: true })
    expect(titleRow?.publishCycle).toBeDefined()
    expect(subtitleRow).toMatchObject({ fadeEdge: true })
    expect(subtitleRow?.autoStart).toBeUndefined()
    expect(subtitleRow?.followCycle).toBe(titleRow?.publishCycle)
  })

  test('falls back to the playlist title, then the app name, when no reference', async () => {
    const noReferenceAudio = { ...AUDIO, book: null, chapter: null, verse: null }

    const withPlaylist = await renderMiniPlayer({ audio: noReferenceAudio, playlist: PLAYLIST })
    expect(withPlaylist.getByText(PLAYLIST.title)).toBeTruthy()

    const withoutPlaylist = await renderMiniPlayer({ audio: noReferenceAudio })
    expect(withoutPlaylist.getByText(APP_NAME)).toBeTruthy()
  })

  test('prefers the section name when the playlist has a single sermon', async () => {
    const noReferenceAudio = { ...AUDIO, book: null, chapter: null, verse: null }
    const singleSermonPlaylist: PlaylistData = {
      ...PLAYLIST,
      sections: [{ itemsSize: 'middle', title: SECTION_TITLE, transform: 'short' }],
      sermons: [AUDIO],
    }

    const { getByText, queryByText } = await renderMiniPlayer({
      audio: noReferenceAudio,
      playlist: singleSermonPlaylist,
    })

    expect(getByText(SECTION_TITLE)).toBeTruthy()
    expect(queryByText(PLAYLIST.title)).toBeNull()
  })

  test('pressing the mini player calls the expand callback', async () => {
    const { getByRole } = await renderMiniPlayer()

    await fireEvent.press(getByRole('button', { name: TITLE_NAME_PATTERN }))

    expect(mockOnPress).toHaveBeenCalledTimes(1)
  })

  test('keeps the row accessible as a button on native', async () => {
    const { getByRole } = await renderMiniPlayer()

    // The row keeps the button role on native (web switches to link so the inner
    // play/pause button is not nested inside another <button>).
    expect(getByRole('button', { name: TITLE_NAME_PATTERN })).toBeTruthy()
  })

  test('pressing the play/pause button calls onPlayPause', async () => {
    const { getByRole } = await renderMiniPlayer()

    await fireEvent.press(getByRole('button', { name: PLAY_LABEL }))

    expect(mockOnPlayPause).toHaveBeenCalledTimes(1)
  })

  test('keeps the transport control inside the same visual box as the artwork', async () => {
    const { getByRole } = await renderMiniPlayer()

    const playButton = getByRole('button', { name: PLAY_LABEL })

    expect(StyleSheet.flatten(playButton.props.style)).toMatchObject({
      height: MINI_ARTWORK_SIZE,
      width: MINI_ARTWORK_SIZE,
    })
    expect(playButton.props.hitSlop).toBe(MINI_PLAY_HIT_SLOP)
  })

  test('expanded bar: the transport sits on the search circle axis', async () => {
    const { getByRole } = await renderMiniPlayer({ barCollapsed: false })

    const row = getByRole('button', { name: TITLE_NAME_PATTERN })

    // The pill spans the row content, so its right edge coincides with the
    // search circle's right edge: a 18dp right inset centres the 40dp transport
    // box on the 76dp circle's axis (38 − 20).
    expect(StyleSheet.flatten(row.props.style)).toMatchObject({
      paddingLeft: MINI_CONTENT_SIDE_INSET,
      paddingRight: MINI_EXPANDED_TRANSPORT_RIGHT_INSET,
    })
  })

  test('collapsed bar: the right gap mirrors the artwork gap', async () => {
    const { getByRole } = await renderMiniPlayer({ barCollapsed: true })

    const row = getByRole('button', { name: TITLE_NAME_PATTERN })

    expect(StyleSheet.flatten(row.props.style)).toMatchObject({
      paddingLeft: MINI_CONTENT_SIDE_INSET,
      paddingRight: MINI_CONTENT_SIDE_INSET,
    })
  })

  test('wide bar: the scroll-collapsed state keeps the expanded insets', async () => {
    mockIsWideLayout.value = true

    const { getByRole } = await renderMiniPlayer({ barCollapsed: true })

    const row = getByRole('button', { name: new RegExp(WIDE_ROW_TEXT) })

    // Wide geometry is pinned to the expanded pose, so the scroll-driven
    // bar-collapse atom must not fold the pill's right inset back either.
    expect(StyleSheet.flatten(row.props.style)).toMatchObject({
      paddingLeft: MINI_CONTENT_SIDE_INSET,
      paddingRight: MINI_EXPANDED_TRANSPORT_RIGHT_INSET,
    })
  })

  test('shows the play icon when paused and the pause icon when playing', async () => {
    const paused = await renderMiniPlayer({ playing: false })
    expect(paused.getByRole('button', { name: PLAY_LABEL })).toBeTruthy()

    const playing = await renderMiniPlayer({ playing: true })
    expect(playing.getByRole('button', { name: PAUSE_LABEL })).toBeTruthy()
  })

  test('gates the buffering spinner on showSpinner', async () => {
    const buffering = await renderMiniPlayer({ showSpinner: true })
    expect(buffering.getByRole('button', { name: PLAY_LABEL })).toBeTruthy()
    expect(buffering.queryByText(PLAY_GLYPH)).toBeNull()

    const ready = await renderMiniPlayer({ showSpinner: false })
    expect(ready.getByText(PLAY_GLYPH)).toBeTruthy()
    expect(ready.getByRole('button', { name: PLAY_LABEL })).toBeTruthy()
  })

  test('keeps the tappable spinner while buffering even when playing', async () => {
    const { getByRole, queryByRole } = await renderMiniPlayer({
      playing: true,
      showSpinner: true,
    })

    const spinner = getByRole('button', { name: PAUSE_LABEL })

    expect(spinner.props.hitSlop).toBe(MINI_PLAY_HIT_SLOP)
    expect(StyleSheet.flatten(spinner.props.style)).toMatchObject({
      height: MINI_ARTWORK_SIZE,
      width: MINI_ARTWORK_SIZE,
    })
    expect(queryByRole('button', { name: PLAY_LABEL })).toBeNull()
  })

  test('pressing the buffering spinner calls onPlayPause', async () => {
    const { getByRole } = await renderMiniPlayer({ showSpinner: true })

    fireEvent.press(getByRole('button', { name: PLAY_LABEL }))

    expect(mockOnPlayPause).toHaveBeenCalledTimes(1)
  })

  test('registers the play/pause onboarding target while the pause step is active', async () => {
    const measureSpy = mockMeasureInWindow({ height: 4, width: 3, x: 1, y: 2 })
    const ctx = createCtx()
    onboardingTourAtom(ctx, { deckIndex: 2, scenarioId: 'player', skippedDeckIndexes: [] })

    await renderWithProviders(<MiniPlayer {...baseProps} />, { ctx })

    await waitFor(() =>
      expect(
        Object.values(ctx.get(onboardingTargetRectsAtom)['player.mini-play-pause'] ?? {}),
      ).toEqual([{ height: 4, width: 3, x: 1, y: 2 }]),
    )

    measureSpy.mockRestore()
  })

  test('wide layout swaps the compact transport for the wide row', async () => {
    mockIsWideLayout.value = true

    const { getByText, queryByRole } = await renderMiniPlayer()

    expect(getByText(WIDE_ROW_TEXT)).toBeTruthy()
    expect(queryByRole('button', { name: PLAY_LABEL })).toBeNull()
  })

  test('compact layout keeps the single play button', async () => {
    const { getByRole, queryByText } = await renderMiniPlayer()

    expect(queryByText(WIDE_ROW_TEXT)).toBeNull()
    expect(getByRole('button', { name: PLAY_LABEL })).toBeTruthy()
  })

  test('shows the expand chevron in the compact pill on desktop web', async () => {
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    try {
      const { getByLabelText, getByText } = await renderMiniPlayer()

      fireEvent.press(getByLabelText(EXPAND_PLAYER_LABEL))

      expect(mockOnPress).toHaveBeenCalledTimes(1)
      expect(getByText('ONBOARDING_TARGET:player.mini-expand')).toBeTruthy()
    } finally {
      restorePlatform.restore()
    }
  })

  test('shows the compact expand chevron on a desktop browser with a touchscreen', async () => {
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    const originalNavigator = globalThis.navigator
    const originalWindow = globalThis.window
    Object.defineProperty(globalThis, 'navigator', {
      configurable: true,
      value: { maxTouchPoints: 5 },
    })
    Object.defineProperty(globalThis, 'window', {
      configurable: true,
      value: { matchMedia: (query: string) => ({ matches: query === FINE_POINTER_QUERY }) },
      writable: true,
    })
    try {
      const { getByLabelText } = await renderMiniPlayer()

      expect(getByLabelText(EXPAND_PLAYER_LABEL)).toBeTruthy()
    } finally {
      restorePlatform.restore()
      Object.defineProperty(globalThis, 'navigator', {
        configurable: true,
        value: originalNavigator,
      })
      Object.defineProperty(globalThis, 'window', {
        configurable: true,
        value: originalWindow,
        writable: true,
      })
    }
  })

  test('hides the compact expand chevron on a mobile browser reporting no desktop pointer', async () => {
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    const originalNavigator = globalThis.navigator
    const originalWindow = globalThis.window
    Object.defineProperty(globalThis, 'navigator', {
      configurable: true,
      value: { maxTouchPoints: 0 },
    })
    Object.defineProperty(globalThis, 'window', {
      configurable: true,
      value: { matchMedia: () => ({ matches: false }) },
      writable: true,
    })
    try {
      const { queryByLabelText } = await renderMiniPlayer()

      expect(queryByLabelText(EXPAND_PLAYER_LABEL)).toBeNull()
    } finally {
      restorePlatform.restore()
      Object.defineProperty(globalThis, 'navigator', {
        configurable: true,
        value: originalNavigator,
      })
      Object.defineProperty(globalThis, 'window', {
        configurable: true,
        value: originalWindow,
        writable: true,
      })
    }
  })

  test('flips the expand chevron and island focusability live in both directions', async () => {
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    const media = installFakePointerMedia({ fine: true, hover: true })
    try {
      const { getByLabelText, getByRole, queryByLabelText } = await renderMiniPlayer()

      expect(getByLabelText(EXPAND_PLAYER_LABEL)).toBeTruthy()
      expect(getByRole('button', { name: TITLE_NAME_PATTERN }).props.tabIndex).toBe(-1)

      await act(async () => {
        media.set({ fine: false, hover: false })
      })
      expect(queryByLabelText(EXPAND_PLAYER_LABEL)).toBeNull()
      expect(getByRole('button', { name: TITLE_NAME_PATTERN }).props.tabIndex).toBeUndefined()

      await act(async () => {
        media.set({ fine: true, hover: true })
      })
      expect(getByLabelText(EXPAND_PLAYER_LABEL)).toBeTruthy()
      expect(getByRole('button', { name: TITLE_NAME_PATTERN }).props.tabIndex).toBe(-1)
    } finally {
      media.restore()
      restorePlatform.restore()
    }
  })

  test('hides the compact expand chevron on touch platforms', async () => {
    const { queryByLabelText } = await renderMiniPlayer()

    expect(queryByLabelText(EXPAND_PLAYER_LABEL)).toBeNull()
  })

  test('non-touch web: the island is not a tab stop but clicking its body still expands', async () => {
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    const originalNavigator = globalThis.navigator
    const originalWindow = globalThis.window
    Object.defineProperty(globalThis, 'navigator', {
      configurable: true,
      value: { maxTouchPoints: 0 },
    })
    Object.defineProperty(globalThis, 'window', {
      configurable: true,
      value: { matchMedia: (query: string) => ({ matches: query === FINE_POINTER_QUERY }) },
      writable: true,
    })
    try {
      const { getByRole } = await renderMiniPlayer()
      const host = getByRole('button', { name: TITLE_NAME_PATTERN })

      expect(host.props.tabIndex).toBe(-1)
      expect(host.props.focusable).toBe(false)
      expect(arrowGroupOptions()).toMatchObject({ containerTabStop: false, disarmed: false })
      fireEvent.press(host)
      expect(mockOnPress).toHaveBeenCalledTimes(1)
    } finally {
      restorePlatform.restore()
      Object.defineProperty(globalThis, 'navigator', {
        configurable: true,
        value: originalNavigator,
      })
      Object.defineProperty(globalThis, 'window', {
        configurable: true,
        value: originalWindow,
        writable: true,
      })
    }
  })

  test('covered desktop web: the arrow group is disarmed and the island is out of the tab order', async () => {
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    const originalNavigator = globalThis.navigator
    const originalWindow = globalThis.window
    Object.defineProperty(globalThis, 'navigator', {
      configurable: true,
      value: { maxTouchPoints: 0 },
    })
    Object.defineProperty(globalThis, 'window', {
      configurable: true,
      value: { matchMedia: (query: string) => ({ matches: query === FINE_POINTER_QUERY }) },
      writable: true,
    })
    try {
      const { getByRole } = await renderMiniPlayer({ isCovered: true })
      const host = getByRole('button', { name: TITLE_NAME_PATTERN })

      expect(arrowGroupOptions()).toMatchObject({ containerTabStop: false, disarmed: true })
      expect(host.props.tabIndex).toBe(-1)
    } finally {
      restorePlatform.restore()
      Object.defineProperty(globalThis, 'navigator', {
        configurable: true,
        value: originalNavigator,
      })
      Object.defineProperty(globalThis, 'window', {
        configurable: true,
        value: originalWindow,
        writable: true,
      })
    }
  })

  test('covered touch web: the arrow group is disarmed so no member keeps a tab stop', async () => {
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    const originalNavigator = globalThis.navigator
    const originalWindow = globalThis.window
    Object.defineProperty(globalThis, 'navigator', {
      configurable: true,
      value: { maxTouchPoints: 5 },
    })
    Object.defineProperty(globalThis, 'window', {
      configurable: true,
      value: { matchMedia: (query: string) => ({ matches: query === '(pointer: coarse)' }) },
      writable: true,
    })
    try {
      const { getByRole } = await renderMiniPlayer({ isCovered: true })
      const host = getByRole('button', { name: TITLE_NAME_PATTERN })

      expect(arrowGroupOptions()).toMatchObject({ containerTabStop: true, disarmed: true })
      expect(host.props.tabIndex).toBe(-1)
    } finally {
      restorePlatform.restore()
      Object.defineProperty(globalThis, 'navigator', {
        configurable: true,
        value: originalNavigator,
      })
      Object.defineProperty(globalThis, 'window', {
        configurable: true,
        value: originalWindow,
        writable: true,
      })
    }
  })

  test('touch web: the island keeps its tab stop and click/Enter expand', async () => {
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    const originalNavigator = globalThis.navigator
    const originalWindow = globalThis.window
    Object.defineProperty(globalThis, 'navigator', {
      configurable: true,
      value: { maxTouchPoints: 5 },
    })
    Object.defineProperty(globalThis, 'window', {
      configurable: true,
      value: { matchMedia: (query: string) => ({ matches: query === '(pointer: coarse)' }) },
      writable: true,
    })
    try {
      const { getByRole } = await renderMiniPlayer()
      const host = getByRole('button', { name: TITLE_NAME_PATTERN })

      expect(host.props.tabIndex).toBeUndefined()
      expect(host.props.focusable).not.toBe(false)
      expect(arrowGroupOptions()).toMatchObject({ containerTabStop: true, disarmed: false })
      fireEvent.press(host)
      expect(mockOnPress).toHaveBeenCalledTimes(1)
    } finally {
      restorePlatform.restore()
      Object.defineProperty(globalThis, 'navigator', {
        configurable: true,
        value: originalNavigator,
      })
      Object.defineProperty(globalThis, 'window', {
        configurable: true,
        value: originalWindow,
        writable: true,
      })
    }
  })
})
