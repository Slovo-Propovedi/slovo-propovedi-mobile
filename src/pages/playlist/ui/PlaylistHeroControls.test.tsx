import { fireEvent } from '@testing-library/react-native'
import { type ReactNode } from 'react'
import { type FocusEvent, Text as MockText, Platform, StyleSheet } from 'react-native'
import { BRAND_COLOR } from 'shared/brand'
import { isKeyboardFocusAtom } from 'shared/lib/focus-visibility/isKeyboardFocus'
import { getSharedTestCtx, renderWithProviders } from 'shared/mocks'
import { FOCUS_RING_TEST_ID } from 'shared/ui'
import { DarkTheme, LightTheme, type ThemeColors } from 'shared/ui/theme'
import { derivePaletteColors } from '../lib/paletteColors'
import { type ArtworkPaletteResult } from '../lib/useArtworkPalette'
import { PlaylistHeroControls } from './PlaylistHeroControls'
import { PLAY_PILL_HEIGHT } from './PlaylistHeroControls.styles'
import { HEADER_ICON_SIZE } from './styles'

jest.mock('expo-router', () => ({
  useIsFocused: () => true,
}))

let mockPageSearchTarget: number | undefined

jest.mock('shared/lib/list-navigation', () => {
  const actual = jest.requireActual('shared/lib/list-navigation')

  return {
    ...actual,
    useFocusTarget: (slot: string) => (slot === 'pageSearch' ? mockPageSearchTarget : undefined),
  }
})

const CLOUD_DOWNLOAD_ICON = 'cloud-download'
const ADD_ALL_OFFLINE_LABEL = 'Добавить все в офлайн'
const LISTEN_PLAYLIST_LABEL = 'Слушать плейлист'
const SCROLL_TO_LIST_LABEL = 'Показать список проповедей'
const PLAY_PILL_WIDTH_RATIO = 0.4

let mockWindowHeight = 800
let mockWindowWidth = 400
let mockNativeFrame: { height: number; width: number } | null = null

jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({
  __esModule: true,
  default: () => ({ fontScale: 1, height: mockWindowHeight, width: mockWindowWidth }),
}))

jest.mock('shared/ui/layout', () => {
  const actual = jest.requireActual('shared/ui/layout')

  return {
    ...actual,
    useNativeWindowFrame: () => mockNativeFrame,
  }
})

const CACHE_STATUS = { allCached: false, cachedCount: 0, totalCount: 0 }
const mockAddAllToOffline = jest.fn()
const mockStopCaching = jest.fn()
const mockIconSpy = jest.fn()
const mockOfflineMenu = {
  allCached: false,
  handleAddAllToOfflineConfirm: mockAddAllToOffline,
  handleStopCaching: mockStopCaching,
  isAddAllToOfflineDisabled: false,
  isCaching: false,
  isOfflineItemsVisible: true,
}

jest.mock('../lib/usePlaylistOfflineMenu', () => ({
  usePlaylistOfflineMenu: () => mockOfflineMenu,
}))

jest.mock('features/onboarding', () => {
  const { Fragment } = jest.requireActual('react')
  return {
    OnboardingTarget: ({ children }: { children: ReactNode }) => <Fragment>{children}</Fragment>,
  }
})

jest.mock('@expo/vector-icons', () => ({
  MaterialCommunityIcons: (props: { name: string }) => {
    mockIconSpy(props)

    return <MockText>{props.name}</MockText>
  },
}))

const mockGlassPill = jest.fn()
let mockListFocusTargetId: number | undefined

jest.mock('shared/ui', () => {
  const actual = jest.requireActual('shared/ui')
  const { View: MockView } = jest.requireActual('react-native')

  return {
    ...actual,
    GlassPill: (props: { children?: ReactNode; style?: unknown }) => {
      mockGlassPill(props)

      return <MockView style={props.style}>{props.children}</MockView>
    },
    useListFocusTargetId: () => mockListFocusTargetId,
  }
})

jest.mock('expo-blur', () => {
  const { View } = jest.requireActual('react-native')
  return { BlurTargetView: View, BlurView: View }
})

jest.mock('expo-linear-gradient', () => {
  const { View } = jest.requireActual('react-native')
  return { LinearGradient: (props: Record<string, unknown>) => <View {...props} /> }
})

const PALETTE = {
  bottomColor: '#123456',
  colors: {
    isDark: true,
    separator: 'rgba(255, 255, 255, 0.2)',
    text: '#ffffff',
    textMuted: 'rgba(255, 255, 255, 0.75)',
  },
}
const BRAND_PALETTE = {
  bottomColor: BRAND_COLOR,
  colors: derivePaletteColors(BRAND_COLOR),
}

const renderControls = async (
  overrides: {
    isPlayAllDisabled?: boolean
    onActionFocus?: (event: FocusEvent) => void
    palette?: ArtworkPaletteResult
    theme?: ThemeColors
  } = {},
) => {
  const onPressPlayAll = jest.fn()
  const onScrollToList = jest.fn()

  const utils = await renderWithProviders(
    <PlaylistHeroControls
      tracksData={[]}
      playlistTitle='Плейлист'
      cacheStatus={CACHE_STATUS}
      onPressPlayAll={onPressPlayAll}
      onScrollToList={onScrollToList}
      theme={overrides.theme ?? DarkTheme}
      palette={overrides.palette ?? PALETTE}
      onActionFocus={overrides.onActionFocus}
      isPlayAllDisabled={overrides.isPlayAllDisabled ?? false}
    />,
  )

  return { ...utils, onPressPlayAll, onScrollToList }
}

describe('<PlaylistHeroControls>', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockWindowHeight = 800
    mockWindowWidth = 400
    mockNativeFrame = null
    mockListFocusTargetId = undefined
    mockPageSearchTarget = undefined
    mockOfflineMenu.allCached = false
    mockOfflineMenu.isAddAllToOfflineDisabled = false
    mockOfflineMenu.isCaching = false
    mockOfflineMenu.isOfflineItemsVisible = true
  })

  test('idle offline button starts caching every sermon with the menu cloud icon', async () => {
    const { getByLabelText, getByText } = await renderControls()

    expect(getByText(CLOUD_DOWNLOAD_ICON)).toBeTruthy()

    await fireEvent.press(getByLabelText(ADD_ALL_OFFLINE_LABEL))

    expect(mockAddAllToOffline).toHaveBeenCalledTimes(1)
  })

  test('caching replaces the spinner with the menu stop icon and stops the run', async () => {
    mockOfflineMenu.isCaching = true
    const { container, getByLabelText, getByText } = await renderControls()

    expect(getByText('stop-circle-outline')).toBeTruthy()
    expect(mockIconSpy).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'stop-circle-outline', size: HEADER_ICON_SIZE }),
    )
    expect(container.queryAll(node => node.type === 'ActivityIndicator')).toHaveLength(0)

    await fireEvent.press(getByLabelText('Остановить добавление в офлайн'))

    expect(mockStopCaching).toHaveBeenCalledTimes(1)
  })

  test('fully cached offline button shows the menu check icon and is disabled', async () => {
    mockOfflineMenu.allCached = true
    const { getByLabelText, getByText } = await renderControls()

    expect(getByText('check-circle-outline')).toBeTruthy()
    expect(mockIconSpy).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'check-circle-outline', size: HEADER_ICON_SIZE }),
    )

    const button = getByLabelText('Все проповеди в офлайне')

    expect(button).toBeDisabled()

    await fireEvent.press(button)

    expect(mockAddAllToOffline).not.toHaveBeenCalled()
    expect(mockStopCaching).not.toHaveBeenCalled()
  })

  test('offline button respects the add-all guards', async () => {
    mockOfflineMenu.isAddAllToOfflineDisabled = true
    const { getByLabelText } = await renderControls()

    expect(getByLabelText(ADD_ALL_OFFLINE_LABEL)).toBeDisabled()
  })

  test('play pill inverts to a white pill on a pink dominant', async () => {
    const pinkDominant = '#ff9ecd'
    const { getByLabelText } = await renderControls({
      palette: {
        bottomColor: pinkDominant,
        colors: derivePaletteColors(pinkDominant),
      },
    })

    expect(getByLabelText(LISTEN_PLAYLIST_LABEL)).toHaveStyle({ backgroundColor: '#ffffff' })
    expect(mockIconSpy).toHaveBeenCalledWith(
      expect.objectContaining({ color: pinkDominant, name: 'play' }),
    )
  })

  test('play pill invokes the screen play-all handler', async () => {
    const { getByLabelText, onPressPlayAll } = await renderControls()

    await fireEvent.press(getByLabelText(LISTEN_PLAYLIST_LABEL))

    expect(onPressPlayAll).toHaveBeenCalledTimes(1)
  })

  test('disabled play pill is dimmed', async () => {
    const { getByLabelText } = await renderControls({ isPlayAllDisabled: true })

    const pill = getByLabelText(LISTEN_PLAYLIST_LABEL)

    expect(pill).toBeDisabled()
    expect(pill).toHaveStyle({ opacity: 0.4 })
  })

  test('glass circles are the shared GlassPill and opt out of the page blur target', async () => {
    await renderControls()

    expect(mockGlassPill).toHaveBeenCalledTimes(2)
    expect(mockGlassPill).toHaveBeenCalledWith(
      expect.objectContaining({ blurTarget: null, shape: 'circle' }),
    )
  })

  test('scroll-down button reveals the sermon list', async () => {
    const { getByLabelText, onScrollToList } = await renderControls()

    await fireEvent.press(getByLabelText(SCROLL_TO_LIST_LABEL))

    expect(onScrollToList).toHaveBeenCalledTimes(1)
  })

  test('side glass buttons match the taller play pill height', async () => {
    const { getByLabelText } = await renderControls()

    expect(getByLabelText(ADD_ALL_OFFLINE_LABEL)).toHaveStyle({
      height: PLAY_PILL_HEIGHT,
      width: PLAY_PILL_HEIGHT,
    })
    expect(getByLabelText(LISTEN_PLAYLIST_LABEL)).toHaveStyle({ height: PLAY_PILL_HEIGHT })
    expect(PLAY_PILL_HEIGHT).toBe(60)
  })

  test('play pill takes the native frame when it reports the other orientation', async () => {
    mockWindowWidth = 400
    mockWindowHeight = 800
    mockNativeFrame = { height: 400, width: 800 }

    const { getByLabelText } = await renderControls()

    expect(getByLabelText(LISTEN_PLAYLIST_LABEL)).toHaveStyle({
      width: 800 * PLAY_PILL_WIDTH_RATIO,
    })
  })

  test('play pill keeps the live window width for a same-orientation resize', async () => {
    mockWindowWidth = 500
    mockWindowHeight = 800
    mockNativeFrame = { height: 800, width: 400 }

    const { getByLabelText } = await renderControls()

    expect(getByLabelText(LISTEN_PLAYLIST_LABEL)).toHaveStyle({
      width: 500 * PLAY_PILL_WIDTH_RATIO,
    })
  })

  test('play glyph grows with the pill', async () => {
    await renderControls()

    expect(mockIconSpy).toHaveBeenCalledWith(expect.objectContaining({ name: 'play', size: 32 }))
  })

  test('brand background flips the pill to the theme background with a brand icon', async () => {
    const { getByLabelText } = await renderControls({
      palette: BRAND_PALETTE,
      theme: DarkTheme,
    })

    expect(getByLabelText(LISTEN_PLAYLIST_LABEL)).toHaveStyle({
      backgroundColor: DarkTheme.background,
    })
    expect(mockIconSpy).toHaveBeenCalledWith(
      expect.objectContaining({ color: BRAND_COLOR, name: 'play' }),
    )
  })

  test('glass button icons follow the glass lightness, not the palette text', async () => {
    await renderControls({ palette: PALETTE, theme: LightTheme })

    expect(mockIconSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        color: LightTheme.text,
        name: CLOUD_DOWNLOAD_ICON,
        size: HEADER_ICON_SIZE,
      }),
    )
    expect(mockIconSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        color: LightTheme.text,
        name: 'arrow-down',
        size: HEADER_ICON_SIZE,
      }),
    )
    // The play pill is not glass: it keeps the palette contrast.
    expect(mockIconSpy).toHaveBeenCalledWith(
      expect.objectContaining({ color: PALETTE.bottomColor, name: 'play' }),
    )

    mockIconSpy.mockClear()
    await renderControls({ palette: PALETTE, theme: DarkTheme })

    expect(mockIconSpy).toHaveBeenCalledWith(
      expect.objectContaining({ color: DarkTheme.text, name: CLOUD_DOWNLOAD_ICON }),
    )
  })

  test('extracted dominant keeps the inverted pill contrast', async () => {
    const { getByLabelText } = await renderControls({ palette: PALETTE, theme: LightTheme })

    expect(getByLabelText(LISTEN_PLAYLIST_LABEL)).toHaveStyle({ backgroundColor: '#ffffff' })
    expect(mockIconSpy).toHaveBeenCalledWith(
      expect.objectContaining({ color: '#123456', name: 'play' }),
    )
  })

  test('routes Down from every hero control to the list focus target', async () => {
    mockListFocusTargetId = 77
    const { getByLabelText } = await renderControls()

    expect(getByLabelText(ADD_ALL_OFFLINE_LABEL).props.nextFocusDown).toBe(77)
    expect(getByLabelText(LISTEN_PLAYLIST_LABEL).props.nextFocusDown).toBe(77)
    expect(getByLabelText(SCROLL_TO_LIST_LABEL).props.nextFocusDown).toBe(77)
  })

  test('routes Up from every hero control to the page search field when it owns the slot', async () => {
    mockPageSearchTarget = 66
    const { getByLabelText } = await renderControls()

    expect(getByLabelText(ADD_ALL_OFFLINE_LABEL).props.nextFocusUp).toBe(66)
    expect(getByLabelText(LISTEN_PLAYLIST_LABEL).props.nextFocusUp).toBe(66)
    expect(getByLabelText(SCROLL_TO_LIST_LABEL).props.nextFocusUp).toBe(66)
  })

  test('leaves hero controls without an explicit Down route outside a list', async () => {
    const { getByLabelText } = await renderControls()

    expect(getByLabelText(ADD_ALL_OFFLINE_LABEL).props.nextFocusDown).toBeUndefined()
    expect(getByLabelText(LISTEN_PLAYLIST_LABEL).props.nextFocusDown).toBeUndefined()
    expect(getByLabelText(SCROLL_TO_LIST_LABEL).props.nextFocusDown).toBeUndefined()
  })

  test('draws the round hero button focus ring inside its bounds at the circle radius', async () => {
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'android')
    isKeyboardFocusAtom(getSharedTestCtx(), true)
    try {
      const { findByTestId, getByLabelText } = await renderControls()

      await fireEvent(getByLabelText(SCROLL_TO_LIST_LABEL), 'focus')

      const ring = await findByTestId(FOCUS_RING_TEST_ID)
      expect(StyleSheet.flatten(ring.props.style)).toMatchObject({
        borderRadius: PLAY_PILL_HEIGHT / 2,
        bottom: 0,
        left: 0,
        right: 0,
        top: 0,
      })
    } finally {
      restorePlatform.restore()
    }
  })

  test('reports focus on every hero action so the page can scroll it into view', async () => {
    const onActionFocus = jest.fn()
    const { getByLabelText } = await renderControls({ onActionFocus })
    const buttons = [
      getByLabelText(ADD_ALL_OFFLINE_LABEL),
      getByLabelText(LISTEN_PLAYLIST_LABEL),
      getByLabelText(SCROLL_TO_LIST_LABEL),
    ]

    await fireEvent(buttons[0], 'focus', { target: 1 })
    await fireEvent(buttons[1], 'focus', { target: 2 })
    await fireEvent(buttons[2], 'focus', { target: 3 })

    expect(onActionFocus).toHaveBeenCalledTimes(3)
    expect(onActionFocus.mock.calls.map(([event]) => (event as FocusEvent).target)).toEqual([
      1, 2, 3,
    ])
  })
})
