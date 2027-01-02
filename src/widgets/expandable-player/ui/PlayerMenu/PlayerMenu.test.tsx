import { createCtx } from '@reatom/framework'
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react-native'
import { Dimensions, Platform, StyleSheet } from 'react-native'
import { Easing, withSpring, withTiming } from 'react-native-reanimated'
import { type TestInstance } from 'test-renderer'
import {
  onboardingExitStepIndexAtom,
  onboardingTargetRectsAtom,
  onboardingTourAtom,
} from 'features/onboarding'
import { sermonCachingEnabledAtom, type TrackCacheVisualState } from 'entities/offline-cache'
import { type PlaybackRate } from 'entities/player'
import { isKeyboardFocusAtom } from 'shared/lib/focus-visibility/isKeyboardFocus'
import { createKeyEvent } from 'shared/lib/testing/createKeyEvent'
import { mockMeasureInWindow } from 'shared/mocks/measure'
import { getSharedTestCtx, renderWithProviders } from 'shared/mocks/renderWithProviders'
import { isOnlineAtom } from 'shared/model'
import { FOCUS_RING_TEST_ID } from 'shared/ui'
import { getMenuMaxWidth, MENU_FOCUS_RING_INSET, MENU_TOUCH_GLOW_SIZE_RATIO } from 'shared/ui/menu'
import { FONT_SIZES } from 'shared/ui/theme'
import { PlayerMenu } from './PlayerMenu'
import { PlayerMenuItems } from './PlayerMenuItems'
import { PlayerSpeedMenu } from './PlayerSpeedMenu'

jest.mock('expo-router', () => ({
  useNavigation: () => ({ addListener: jest.fn() }),
}))

let mockTopInset = 0

jest.mock('react-native-safe-area-context', () => {
  const actual = jest.requireActual('react-native-safe-area-context')

  return {
    ...actual,
    useSafeAreaInsets: () => ({ bottom: 0, left: 0, right: 0, top: mockTopInset }),
  }
})

const mockOnClose = jest.fn()
const mockOnShowDetails = jest.fn()
const mockOnToggleCache = jest.fn()
const mockSetPlaybackRate = jest.fn().mockResolvedValue(undefined)
const mockOnShowSpeed = jest.fn()
const mockOnOpenSoundSettings = jest.fn()
const mockOnSelect = jest.fn()
const mockOnBack = jest.fn()
const mockOnRequestRemoveFromPlaylist = jest.fn()
const mockOnShare = jest.fn()
const mockOnAddToPlaylist = jest.fn()
const mockOnToggleFavorite = jest.fn()
const mockUseMenuArrowFocus = jest.fn((_options: { visible?: boolean }) => {})
const mockArrowFocusResult: {
  current: {
    menuProps: { onKeyDown: (event: unknown) => void; ref: (node: unknown) => void }
  } | null
} = { current: null }

jest.mock('shared/lib/arrow-group', () => {
  const actual = jest.requireActual('shared/lib/arrow-group')
  return {
    ...actual,
    useMenuArrowFocus: (options: { visible?: boolean }) => {
      const result = actual.useMenuArrowFocus(options)
      mockArrowFocusResult.current = result
      mockUseMenuArrowFocus(options)

      return result
    },
  }
})

const CLOUD_STATE: TrackCacheVisualState = 'cloud'

jest.mock('entities/player', () => ({
  PLAYBACK_RATES: [0.75, 1, 1.25, 1.5, 2],
  usePlaybackRate: () => ({ rate: 1, setPlaybackRate: mockSetPlaybackRate }),
}))

const mockIoniconsSpy = jest.fn()
const mockMaterialCommunityIconsSpy = jest.fn()

jest.mock('@expo/vector-icons', () => {
  const actual = jest.requireActual('@expo/vector-icons')
  const { Text } = jest.requireActual('react-native')
  return {
    ...actual,
    Ionicons: (props: { name: string }) => {
      mockIoniconsSpy(props)
      return <Text>{props.name}</Text>
    },
    MaterialCommunityIcons: (props: { name: string }) => {
      mockMaterialCommunityIconsSpy(props)
      return <Text>{props.name}</Text>
    },
  }
})

const SPEED_LABEL = 'Скорость воспроизведения'
const ADD_TILE_LABEL = 'До\u00ADба\u00ADвить'
const FAVORITE_TILE_LABEL = 'Из\u00ADбран\u00ADное'
const SHARE_TILE_LABEL = 'По\u00ADде\u00ADлить\u00ADся'
const SHARE_ROW_TEXT = 'Поделиться проповедью'
const SOUND_SETTINGS_LABEL = 'Настройки звука'
const REMOVE_FROM_PLAYLIST_LABEL = 'Удалить из текущего плейлиста и открыть в другом'
const DETAILS_TARGET_ID = 'player-fullscreen.menu-details'
const BACKDROP_TEST_ID = 'player-menu-backdrop'
const WRAPPER_TEST_ID = 'player-menu-wrapper'
const DIVIDER_TEST_ID = 'menu-group-divider'
const COMPACT_ROW_PADDING_VERTICAL = 22
const MIN_TOUCH_TARGET = 44
const RECT = { height: 4, width: 3, x: 1, y: 2 }

const mockedWithSpring = withSpring as jest.Mock
const mockedWithTiming = withTiming as jest.Mock
const defaultWithTimingImpl = mockedWithTiming.getMockImplementation()

const renderMenu = async ({
  canRemoveFromPlaylist = false,
}: {
  canRemoveFromPlaylist?: boolean
} = {}) =>
  renderWithProviders(
    <PlayerMenu
      isFavorite={false}
      onClose={mockOnClose}
      onShare={mockOnShare}
      visualState={CLOUD_STATE}
      onShowDetails={mockOnShowDetails}
      onToggleCache={mockOnToggleCache}
      onAddToPlaylist={mockOnAddToPlaylist}
      onToggleFavorite={mockOnToggleFavorite}
      canRemoveFromPlaylist={canRemoveFromPlaylist}
      onOpenSoundSettings={mockOnOpenSoundSettings}
      onRequestRemoveFromPlaylist={mockOnRequestRemoveFromPlaylist}
    />,
  )

const triggerOnLayout = async (container: TestInstance) => {
  const layoutView = container.queryAll(node => node.props.onLayout !== undefined, {
    includeSelf: true,
  })[0]
  await act(async () => {
    fireEvent(layoutView, 'layout', {
      nativeEvent: { layout: { height: 200, width: 200, x: 0, y: 0 } },
    })
  })
}

describe('<PlayerMenu>', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockSetPlaybackRate.mockResolvedValue(undefined)
  })

  test('aligns the sheet menu box by the trigger glyph inset and grid padding', async () => {
    const { getByTestId } = await renderWithProviders(
      <PlayerMenu
        isFavorite={false}
        onClose={mockOnClose}
        onShare={mockOnShare}
        anchorContentInset={16}
        visualState={CLOUD_STATE}
        canRemoveFromPlaylist={false}
        onShowDetails={mockOnShowDetails}
        onToggleCache={mockOnToggleCache}
        onOpenSoundSettings={mockOnOpenSoundSettings}
        anchor={{ height: 36, width: 44, x: 300, y: 500 }}
      />,
    )

    // right offset = glyph inset (16) - grid horizontal padding (16).
    expect(StyleSheet.flatten(getByTestId(WRAPPER_TEST_ID).props.style)).toMatchObject({
      right: 0,
    })
  })

  test('reveals the sheet through the shared menu entrance animation', async () => {
    const { container } = await renderMenu()

    await triggerOnLayout(container)

    expect(mockedWithSpring).not.toHaveBeenCalled()
    expect(mockedWithTiming).toHaveBeenCalledWith(1, {
      duration: 220,
      easing: Easing.out(Easing.cubic),
    })
    // Opacity pops in at the button (0.5) and snaps opaque in the first 5% of the growth.
    expect(mockedWithTiming).toHaveBeenCalledWith(1, { duration: 30 })
  })

  test('lays the sheet content out at the final menu width pinned right so the morph only clips it', async () => {
    const { container } = await renderWithProviders(
      <PlayerMenu
        onClose={mockOnClose}
        onShare={mockOnShare}
        visualState={CLOUD_STATE}
        canRemoveFromPlaylist={false}
        onShowDetails={mockOnShowDetails}
        onToggleCache={mockOnToggleCache}
        onOpenSoundSettings={mockOnOpenSoundSettings}
        anchor={{ height: 36, width: 44, x: 300, y: 500 }}
      />,
    )
    const { height, width } = Dimensions.get('window')
    const contentBoxes = container.queryAll(
      node => StyleSheet.flatten(node.props.style)?.width === getMenuMaxWidth({ height, width }),
      { includeSelf: true },
    )

    expect(contentBoxes).toHaveLength(1)
    expect(StyleSheet.flatten(contentBoxes[0].props.style)).toMatchObject({
      alignSelf: 'flex-end',
    })
  })

  test('renders without crashing', async () => {
    const { toJSON } = await renderWithProviders(
      <PlayerMenu
        onClose={mockOnClose}
        onShare={mockOnShare}
        visualState={CLOUD_STATE}
        canRemoveFromPlaylist={false}
        onShowDetails={mockOnShowDetails}
        onToggleCache={mockOnToggleCache}
        onOpenSoundSettings={mockOnOpenSoundSettings}
      />,
    )
    expect(toJSON()).toBeTruthy()
  })

  test('requesting removal calls the callback and closes the menu', async () => {
    const { container, getByText } = await renderMenu({ canRemoveFromPlaylist: true })

    await triggerOnLayout(container)

    fireEvent.press(getByText(REMOVE_FROM_PLAYLIST_LABEL))

    expect(mockOnRequestRemoveFromPlaylist).toHaveBeenCalledTimes(1)
    expect(mockOnClose).toHaveBeenCalledTimes(1)
  })

  test('hides the remove item when the snapshot is not removable', async () => {
    const { queryByText } = await renderMenu({ canRemoveFromPlaylist: false })

    expect(queryByText(REMOVE_FROM_PLAYLIST_LABEL)).toBeNull()
  })

  test('selecting a rate calls setPlaybackRate before onClose', async () => {
    const { container, getByText } = await renderWithProviders(
      <PlayerMenu
        onClose={mockOnClose}
        onShare={mockOnShare}
        visualState={CLOUD_STATE}
        canRemoveFromPlaylist={false}
        onShowDetails={mockOnShowDetails}
        onToggleCache={mockOnToggleCache}
        onOpenSoundSettings={mockOnOpenSoundSettings}
      />,
    )

    await triggerOnLayout(container)

    const speedButton = await getByText(SPEED_LABEL)
    await act(async () => {
      fireEvent.press(speedButton)
    })

    const rate15 = await getByText('1.5x')
    await act(async () => {
      fireEvent.press(rate15)
    })

    expect(mockSetPlaybackRate).toHaveBeenCalledTimes(1)
    expect(mockSetPlaybackRate).toHaveBeenCalledWith(1.5)
    expect(mockOnClose).toHaveBeenCalledTimes(1)

    const setRateOrder = mockSetPlaybackRate.mock.invocationCallOrder[0]
    const onCloseOrder = mockOnClose.mock.invocationCallOrder[0]
    expect(setRateOrder).toBeLessThan(onCloseOrder)
  })

  test('pressing sound settings opens the sheet, then closes the menu', async () => {
    const { container, getByText } = await renderWithProviders(
      <PlayerMenu
        onClose={mockOnClose}
        onShare={mockOnShare}
        visualState={CLOUD_STATE}
        canRemoveFromPlaylist={false}
        onShowDetails={mockOnShowDetails}
        onToggleCache={mockOnToggleCache}
        onOpenSoundSettings={mockOnOpenSoundSettings}
      />,
    )

    await triggerOnLayout(container)

    await act(async () => {
      fireEvent.press(getByText(SOUND_SETTINGS_LABEL))
    })

    expect(mockOnOpenSoundSettings).toHaveBeenCalledTimes(1)

    const openOrder = mockOnOpenSoundSettings.mock.invocationCallOrder[0]
    const onCloseOrder = mockOnClose.mock.invocationCallOrder[0]
    expect(openOrder).toBeLessThan(onCloseOrder)
  })

  test('pressing share opens the share flow, then closes the menu', async () => {
    const { container, getByText } = await renderWithProviders(
      <PlayerMenu
        onClose={mockOnClose}
        onShare={mockOnShare}
        visualState={CLOUD_STATE}
        canRemoveFromPlaylist={false}
        onShowDetails={mockOnShowDetails}
        onToggleCache={mockOnToggleCache}
        onOpenSoundSettings={mockOnOpenSoundSettings}
      />,
    )

    await triggerOnLayout(container)

    await act(async () => {
      fireEvent.press(getByText(SHARE_TILE_LABEL))
    })

    expect(mockOnShare).toHaveBeenCalledTimes(1)

    const shareOrder = mockOnShare.mock.invocationCallOrder[0]
    const onCloseOrder = mockOnClose.mock.invocationCallOrder[0]
    expect(shareOrder).toBeLessThan(onCloseOrder)
  })

  test('renders the primary grid tiles in the order Добавить, Избранное, Поделиться', async () => {
    const { container } = await renderMenu()

    await triggerOnLayout(container)

    const GRID_LABELS = [ADD_TILE_LABEL, FAVORITE_TILE_LABEL, SHARE_TILE_LABEL]
    const rendered = (
      screen.root?.queryAll(
        node =>
          typeof node.props.children === 'string' && GRID_LABELS.includes(node.props.children),
      ) ?? []
    ).map(node => node.props.children)

    expect(rendered).toEqual(GRID_LABELS)
  })

  test('pressing the add tile opens add-to-playlist, then closes the menu', async () => {
    const { container, getByText } = await renderMenu()

    await triggerOnLayout(container)

    await act(async () => {
      fireEvent.press(getByText(ADD_TILE_LABEL))
    })

    expect(mockOnAddToPlaylist).toHaveBeenCalledTimes(1)
    expect(mockOnClose).toHaveBeenCalledTimes(1)

    const addOrder = mockOnAddToPlaylist.mock.invocationCallOrder[0]
    const onCloseOrder = mockOnClose.mock.invocationCallOrder[0]
    expect(addOrder).toBeLessThan(onCloseOrder)
  })

  test('pressing the favorite tile toggles favorite, then closes the menu', async () => {
    const { container, getByText } = await renderMenu()

    await triggerOnLayout(container)

    await act(async () => {
      fireEvent.press(getByText(FAVORITE_TILE_LABEL))
    })

    expect(mockOnToggleFavorite).toHaveBeenCalledTimes(1)
    expect(mockOnClose).toHaveBeenCalledTimes(1)

    const favoriteOrder = mockOnToggleFavorite.mock.invocationCallOrder[0]
    const onCloseOrder = mockOnClose.mock.invocationCallOrder[0]
    expect(favoriteOrder).toBeLessThan(onCloseOrder)
  })
})

describe('<PlayerMenu> sheet close animation', () => {
  const callbacks: Array<(finished: boolean) => void> = []

  beforeEach(() => {
    jest.clearAllMocks()
    callbacks.length = 0
    mockedWithTiming.mockImplementation(
      (toValue: unknown, _config: unknown, callback?: (finished: boolean) => void) => {
        if (callback) callbacks.push(callback)

        return toValue
      },
    )
  })

  afterEach(() => {
    mockedWithTiming.mockImplementation(defaultWithTimingImpl)
  })

  test('keeps the sheet mounted until the close timing finishes', async () => {
    const { getByText, queryByText, rerender } = await renderMenu()

    await act(async () => {
      rerender(
        <PlayerMenu
          visible={false}
          onClose={mockOnClose}
          onShare={mockOnShare}
          visualState={CLOUD_STATE}
          canRemoveFromPlaylist={false}
          onShowDetails={mockOnShowDetails}
          onToggleCache={mockOnToggleCache}
          onOpenSoundSettings={mockOnOpenSoundSettings}
        />,
      )
    })

    expect(getByText(SHARE_TILE_LABEL)).toBeTruthy()

    await act(async () => {
      callbacks.forEach(callback => callback(true))
    })

    expect(queryByText(SHARE_TILE_LABEL)).toBeNull()
  })

  test('disarms arrow focus while the sheet is closing', async () => {
    const { rerender } = await renderMenu()

    expect(mockUseMenuArrowFocus).toHaveBeenLastCalledWith(
      expect.objectContaining({ visible: true }),
    )

    await act(async () => {
      rerender(
        <PlayerMenu
          visible={false}
          onClose={mockOnClose}
          onShare={mockOnShare}
          visualState={CLOUD_STATE}
          canRemoveFromPlaylist={false}
          onShowDetails={mockOnShowDetails}
          onToggleCache={mockOnToggleCache}
          onOpenSoundSettings={mockOnOpenSoundSettings}
        />,
      )
    })

    expect(mockUseMenuArrowFocus).toHaveBeenLastCalledWith(
      expect.objectContaining({ visible: false }),
    )
  })

  test('caps the sheet height above the trigger so the menu stays below the safe-area top', async () => {
    mockTopInset = 43
    try {
      const { container } = await renderWithProviders(
        <PlayerMenu
          isFavorite={false}
          onClose={mockOnClose}
          onShare={mockOnShare}
          visualState={CLOUD_STATE}
          canRemoveFromPlaylist={false}
          onShowDetails={mockOnShowDetails}
          onToggleCache={mockOnToggleCache}
          onOpenSoundSettings={mockOnOpenSoundSettings}
          anchor={{ height: 36, width: 44, x: 300, y: 400 }}
        />,
      )

      const painted = container.queryAll(
        node => StyleSheet.flatten(node.props.style)?.maxWidth !== undefined,
        { includeSelf: true },
      )

      // Available above the trigger down to gap + safe-area top: 400 - (4 + 43) = 353.
      expect(painted[painted.length - 1]).toHaveStyle({ maxHeight: 353 })
    } finally {
      mockTopInset = 0
    }
  })

  test('caps the sheet menu height at the absolute ceiling on a tall viewport', async () => {
    const { container } = await renderMenu()

    // The painted surface carries the dynamic width cap; the height cap lands
    // on the same node.
    const painted = container.queryAll(
      node => StyleSheet.flatten(node.props.style)?.maxWidth !== undefined,
      { includeSelf: true },
    )

    expect(painted[painted.length - 1]).toHaveStyle({ maxHeight: 700 })
  })

  test('caps the sheet menu height to the viewport minus both gap margins on a short viewport', async () => {
    jest.spyOn(Dimensions, 'get').mockReturnValue({
      fontScale: 1,
      height: 500,
      scale: 1,
      width: 390,
    })
    try {
      const { container } = await renderMenu()

      const painted = container.queryAll(
        node => StyleSheet.flatten(node.props.style)?.maxWidth !== undefined,
        { includeSelf: true },
      )

      expect(painted[painted.length - 1]).toHaveStyle({ maxHeight: 492 })
    } finally {
      jest.restoreAllMocks()
    }
  })
})

describe('<PlayerMenu> anchored variant', () => {
  const renderAnchoredMenu = () =>
    renderWithProviders(
      <PlayerMenu
        variant='anchored'
        onClose={mockOnClose}
        onShare={mockOnShare}
        visualState={CLOUD_STATE}
        canRemoveFromPlaylist={false}
        onShowDetails={mockOnShowDetails}
        onToggleCache={mockOnToggleCache}
        onOpenSoundSettings={mockOnOpenSoundSettings}
      />,
    )

  test('suppresses its own backdrop — the portal provides one', async () => {
    const { queryByTestId } = await renderAnchoredMenu()

    expect(queryByTestId(BACKDROP_TEST_ID)).toBeNull()
  })

  test('keeps the backdrop in the default sheet variant', async () => {
    const { getByTestId } = await renderMenu()

    expect(getByTestId(BACKDROP_TEST_ID)).toBeTruthy()
  })

  test('paints no dim over the content — the backdrop stays transparent', async () => {
    const { getByTestId } = await renderMenu()

    expect(StyleSheet.flatten(getByTestId(BACKDROP_TEST_ID).props.style)).not.toHaveProperty(
      'backgroundColor',
    )
  })

  test('keeps the invisible backdrop press surface out of D-pad focus', async () => {
    const { getByTestId } = await renderMenu()
    const backdropSurface = getByTestId(BACKDROP_TEST_ID).queryAll(
      node => node.props.tabIndex === -1 && node.props.focusable !== undefined,
    )[0]

    expect(backdropSurface?.props.focusable).toBe(false)
  })

  test('omits the sheet animation wrapper', async () => {
    const { getByText, queryByTestId } = await renderAnchoredMenu()

    expect(queryByTestId(WRAPPER_TEST_ID)).toBeNull()
    expect(getByText(SHARE_TILE_LABEL)).toBeTruthy()
  })

  test('keeps the kernel-animated wrapper in the sheet variant', async () => {
    const { container, getByTestId, queryByTestId } = await renderMenu()

    await triggerOnLayout(container)

    const wrapperStyle = StyleSheet.flatten(getByTestId(WRAPPER_TEST_ID).props.style)

    expect(wrapperStyle.position).toBe('absolute')
    // Radius morph lives on the painted content node, not the transparent wrapper.
    expect(wrapperStyle.borderRadius).toBeUndefined()
    // Glow is rendered (opacity-driven) for drag feedback parity with AnchoredDropdown,
    // sized from the painted container width (layout was 200 wide).
    const glow = queryByTestId('anchored-dropdown-touch-glow')
    expect(glow).toBeTruthy()
    expect(StyleSheet.flatten(glow?.props.style)).toMatchObject({
      aspectRatio: 1,
      width: 200 * MENU_TOUCH_GLOW_SIZE_RATIO,
    })
  })

  test('shows the share item, so the mini pill can share too', async () => {
    const { getByText } = await renderAnchoredMenu()

    expect(getByText(SHARE_TILE_LABEL)).toBeTruthy()
  })

  test('pins the painted menu width to its cap so long labels wrap', async () => {
    const { container } = await renderAnchoredMenu()

    const painted = container.queryAll(
      node => StyleSheet.flatten(node.props.style)?.maxWidth !== undefined,
      { includeSelf: true },
    )

    expect(painted).toHaveLength(1)
    expect(painted[0]).toHaveStyle({ maxWidth: 525, minWidth: 525 })
    expect(
      container.queryAll(node => StyleSheet.flatten(node.props.style)?.minWidth === 180, {
        includeSelf: true,
      }),
    ).toHaveLength(0)
  })

  test('pins the painted menu width to the absolute ceiling on a desktop viewport', async () => {
    jest.spyOn(Dimensions, 'get').mockReturnValue({
      fontScale: 1,
      height: 900,
      scale: 1,
      width: 1440,
    })
    try {
      const { container } = await renderAnchoredMenu()

      const painted = container.queryAll(
        node => StyleSheet.flatten(node.props.style)?.maxWidth !== undefined,
        { includeSelf: true },
      )

      expect(painted[0]).toHaveStyle({ maxWidth: 600, minWidth: 600 })
    } finally {
      jest.restoreAllMocks()
    }
  })

  test('pins the painted menu width to 70% of the screen width on a phone viewport', async () => {
    jest.spyOn(Dimensions, 'get').mockReturnValue({
      fontScale: 1,
      height: 844,
      scale: 1,
      width: 390,
    })
    try {
      const { container } = await renderAnchoredMenu()

      const painted = container.queryAll(
        node => StyleSheet.flatten(node.props.style)?.maxWidth !== undefined,
        { includeSelf: true },
      )

      expect(painted[0]).toHaveStyle({ maxWidth: 273, minWidth: 273 })
    } finally {
      jest.restoreAllMocks()
    }
  })

  test('caps the painted menu height at the absolute ceiling on a tall viewport', async () => {
    const { container } = await renderAnchoredMenu()

    const painted = container.queryAll(
      node => StyleSheet.flatten(node.props.style)?.maxWidth !== undefined,
      { includeSelf: true },
    )

    // Default test window is 750×1334: viewport − 2·gap (1326) loses to the
    // absolute 700 ceiling.
    expect(painted[0]).toHaveStyle({ maxHeight: 700 })
  })

  test('insets the menu content from the surface on top and bottom', async () => {
    const { container } = await renderAnchoredMenu()

    const painted = container.queryAll(
      node => StyleSheet.flatten(node.props.style)?.maxWidth !== undefined,
      { includeSelf: true },
    )

    expect(painted[0]).toHaveStyle({ paddingVertical: 20 })
  })
})

describe('<PlayerMenu> focus ring on web', () => {
  test('insets the row focus ring so the rounded clip never cuts it', async () => {
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    isKeyboardFocusAtom(getSharedTestCtx(), true)
    try {
      await renderWithProviders(
        <PlayerMenu
          onClose={mockOnClose}
          onShare={mockOnShare}
          visualState={CLOUD_STATE}
          canRemoveFromPlaylist={false}
          onShowDetails={mockOnShowDetails}
          onToggleCache={mockOnToggleCache}
          onOpenSoundSettings={mockOnOpenSoundSettings}
          anchor={{ height: 36, width: 44, x: 300, y: 500 }}
        />,
      )
      await fireEvent(screen.getByRole('menuitem', { name: SOUND_SETTINGS_LABEL }), 'focus')

      const ringStyle = StyleSheet.flatten(screen.getByTestId(FOCUS_RING_TEST_ID).props.style)

      expect(ringStyle).toMatchObject({
        bottom: MENU_FOCUS_RING_INSET,
        left: MENU_FOCUS_RING_INSET,
        right: MENU_FOCUS_RING_INSET,
        top: MENU_FOCUS_RING_INSET,
      })
    } finally {
      restorePlatform.restore()
    }
  })
})

describe('<PlayerMenu> sheet backdrop on desktop web', () => {
  const DESKTOP_WINDOW = { fontScale: 1, height: 900, scale: 1, width: 1440 }
  const RIGHT_ANCHOR = { height: 36, width: 44, x: 1340, y: 640 }

  test('covers the whole viewport from a right-edge anchor', async () => {
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    jest.spyOn(Dimensions, 'get').mockReturnValue(DESKTOP_WINDOW)
    try {
      const { getByTestId } = await renderWithProviders(
        <PlayerMenu
          anchor={RIGHT_ANCHOR}
          onClose={mockOnClose}
          onShare={mockOnShare}
          visualState={CLOUD_STATE}
          canRemoveFromPlaylist={false}
          onShowDetails={mockOnShowDetails}
          onToggleCache={mockOnToggleCache}
          onOpenSoundSettings={mockOnOpenSoundSettings}
        />,
      )

      const backdropStyle = StyleSheet.flatten(getByTestId(BACKDROP_TEST_ID).props.style)

      expect(backdropStyle).toMatchObject({
        bottom: RIGHT_ANCHOR.y + RIGHT_ANCHOR.height - DESKTOP_WINDOW.height,
        left: -RIGHT_ANCHOR.x,
        position: 'absolute',
        right: RIGHT_ANCHOR.x + RIGHT_ANCHOR.width - DESKTOP_WINDOW.width,
        top: -RIGHT_ANCHOR.y,
      })
    } finally {
      restorePlatform.restore()
      jest.restoreAllMocks()
    }
  })
})

describe('<PlayerMenuItems>', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  test('shows speed row with current rate', async () => {
    const { getByText } = await renderWithProviders(
      <PlayerMenuItems
        rate={1}
        onShare={mockOnShare}
        visualState={CLOUD_STATE}
        onDetails={mockOnShowDetails}
        onShowSpeed={mockOnShowSpeed}
        onToggleCache={mockOnToggleCache}
        onOpenSoundSettings={mockOnOpenSoundSettings}
      />,
    )
    expect(getByText('Скорость воспроизведения')).toBeTruthy()
    expect(getByText('1x')).toBeTruthy()
  })

  test('shows non-1 rate value correctly', async () => {
    const { getByText } = await renderWithProviders(
      <PlayerMenuItems
        rate={1.5}
        onShare={mockOnShare}
        visualState={CLOUD_STATE}
        onDetails={mockOnShowDetails}
        onShowSpeed={mockOnShowSpeed}
        onToggleCache={mockOnToggleCache}
        onOpenSoundSettings={mockOnOpenSoundSettings}
      />,
    )
    expect(getByText('1.5x')).toBeTruthy()
  })

  test('shows the current rate as the secondary menu line', async () => {
    const { getByText } = await renderWithProviders(
      <PlayerMenuItems
        rate={1.5}
        onShare={mockOnShare}
        visualState={CLOUD_STATE}
        onDetails={mockOnShowDetails}
        onShowSpeed={mockOnShowSpeed}
        onToggleCache={mockOnToggleCache}
        onOpenSoundSettings={mockOnOpenSoundSettings}
      />,
    )

    expect(getByText('1.5x')).toHaveStyle({ fontSize: FONT_SIZES.sm, marginTop: 2 })
  })

  test('renders menu rows with the shared 24px icon column', async () => {
    await renderWithProviders(
      <PlayerMenuItems
        rate={1}
        onShare={mockOnShare}
        visualState={CLOUD_STATE}
        onDetails={mockOnShowDetails}
        onShowSpeed={mockOnShowSpeed}
        onToggleCache={mockOnToggleCache}
        onOpenSoundSettings={mockOnOpenSoundSettings}
      />,
    )

    expect(mockIoniconsSpy).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'information-circle-outline', size: 24 }),
    )
  })

  test('pressing speed row calls onShowSpeed', async () => {
    const { getByRole } = await renderWithProviders(
      <PlayerMenuItems
        rate={1}
        onShare={mockOnShare}
        visualState={CLOUD_STATE}
        onDetails={mockOnShowDetails}
        onShowSpeed={mockOnShowSpeed}
        onToggleCache={mockOnToggleCache}
        onOpenSoundSettings={mockOnOpenSoundSettings}
      />,
    )
    fireEvent.press(getByRole('button', { name: SPEED_LABEL }))
    expect(mockOnShowSpeed).toHaveBeenCalledTimes(1)
  })

  test('sound settings row is active and calls onOpenSoundSettings', async () => {
    const { getByRole } = await renderWithProviders(
      <PlayerMenuItems
        rate={1}
        onShare={mockOnShare}
        visualState={CLOUD_STATE}
        onDetails={mockOnShowDetails}
        onShowSpeed={mockOnShowSpeed}
        onToggleCache={mockOnToggleCache}
        onOpenSoundSettings={mockOnOpenSoundSettings}
      />,
    )
    fireEvent.press(getByRole('button', { name: SOUND_SETTINGS_LABEL }))
    expect(mockOnOpenSoundSettings).toHaveBeenCalledTimes(1)
  })

  test('share row is active and calls onShare', async () => {
    const { getByText } = await renderWithProviders(
      <PlayerMenuItems
        rate={1}
        onShare={mockOnShare}
        visualState={CLOUD_STATE}
        onDetails={mockOnShowDetails}
        onShowSpeed={mockOnShowSpeed}
        onToggleCache={mockOnToggleCache}
        onOpenSoundSettings={mockOnOpenSoundSettings}
      />,
    )
    fireEvent.press(getByText(SHARE_TILE_LABEL))
    expect(mockOnShare).toHaveBeenCalledTimes(1)
  })

  test('pressing details calls onDetails', async () => {
    const { getByText } = await renderWithProviders(
      <PlayerMenuItems
        rate={1}
        onShare={mockOnShare}
        visualState={CLOUD_STATE}
        onDetails={mockOnShowDetails}
        onShowSpeed={mockOnShowSpeed}
        onToggleCache={mockOnToggleCache}
        onOpenSoundSettings={mockOnOpenSoundSettings}
      />,
    )
    fireEvent.press(getByText('Подробнее'))
    expect(mockOnShowDetails).toHaveBeenCalledTimes(1)
  })

  test('renders the grid tiles Добавить, Избранное, Поделиться in order before the rows', async () => {
    await renderWithProviders(
      <PlayerMenuItems
        rate={1}
        isFavorite
        onShare={mockOnShare}
        visualState={CLOUD_STATE}
        onDetails={mockOnShowDetails}
        onShowSpeed={mockOnShowSpeed}
        onToggleCache={mockOnToggleCache}
        onAddToPlaylist={mockOnAddToPlaylist}
        onToggleFavorite={mockOnToggleFavorite}
        onOpenSoundSettings={mockOnOpenSoundSettings}
      />,
    )

    const GRID_LABELS = [ADD_TILE_LABEL, FAVORITE_TILE_LABEL, SHARE_TILE_LABEL]
    const rendered = (
      screen.root?.queryAll(
        node =>
          typeof node.props.children === 'string' && GRID_LABELS.includes(node.props.children),
      ) ?? []
    ).map(node => node.props.children)

    expect(rendered).toEqual(GRID_LABELS)
    expect(mockIoniconsSpy).toHaveBeenCalledWith(expect.objectContaining({ name: 'heart' }))
  })

  test('draws the first divider between the grid and the first row', async () => {
    await renderWithProviders(
      <PlayerMenuItems
        rate={1}
        onShare={mockOnShare}
        visualState={CLOUD_STATE}
        onDetails={mockOnShowDetails}
        onShowSpeed={mockOnShowSpeed}
        onToggleCache={mockOnToggleCache}
        onOpenSoundSettings={mockOnOpenSoundSettings}
      />,
    )

    const nodes = screen.root?.queryAll(
      node =>
        node.props.testID === DIVIDER_TEST_ID ||
        node.props.children === SHARE_TILE_LABEL ||
        node.props.children === 'Подробнее',
    )
    const sequence = (nodes ?? []).map(node =>
      node.props.testID === DIVIDER_TEST_ID ? 'divider' : node.props.children,
    )

    expect(sequence.slice(0, 3)).toEqual([SHARE_TILE_LABEL, 'divider', 'Подробнее'])
  })

  test('no longer renders the duplicated share and add-to-playlist rows', async () => {
    await renderWithProviders(
      <PlayerMenuItems
        rate={1}
        onShare={mockOnShare}
        visualState={CLOUD_STATE}
        onDetails={mockOnShowDetails}
        onShowSpeed={mockOnShowSpeed}
        onToggleCache={mockOnToggleCache}
        onAddToPlaylist={mockOnAddToPlaylist}
        onToggleFavorite={mockOnToggleFavorite}
        onOpenSoundSettings={mockOnOpenSoundSettings}
      />,
    )

    expect(screen.queryByText(SHARE_ROW_TEXT)).toBeNull()
    expect(screen.queryByText('Добавить в плейлист')).toBeNull()
  })

  test('pressing the grid tiles calls their handlers', async () => {
    await renderWithProviders(
      <PlayerMenuItems
        rate={1}
        onShare={mockOnShare}
        visualState={CLOUD_STATE}
        onDetails={mockOnShowDetails}
        onShowSpeed={mockOnShowSpeed}
        onToggleCache={mockOnToggleCache}
        onAddToPlaylist={mockOnAddToPlaylist}
        onToggleFavorite={mockOnToggleFavorite}
        onOpenSoundSettings={mockOnOpenSoundSettings}
      />,
    )

    await act(async () => {
      fireEvent.press(screen.getByText(ADD_TILE_LABEL))
    })
    await act(async () => {
      fireEvent.press(screen.getByText(FAVORITE_TILE_LABEL))
    })

    expect(mockOnAddToPlaylist).toHaveBeenCalledTimes(1)
    expect(mockOnToggleFavorite).toHaveBeenCalledTimes(1)
  })

  test('does not call onToggleCache when offline and not cached', async () => {
    const { ctx, getByText } = await renderWithProviders(
      <PlayerMenuItems
        rate={1}
        onShare={mockOnShare}
        visualState={CLOUD_STATE}
        onDetails={mockOnShowDetails}
        onShowSpeed={mockOnShowSpeed}
        onToggleCache={mockOnToggleCache}
        onOpenSoundSettings={mockOnOpenSoundSettings}
      />,
    )
    await act(async () => {
      isOnlineAtom(ctx, false)
    })
    fireEvent.press(getByText('Добавить в офлайн'))
    expect(mockOnToggleCache).not.toHaveBeenCalled()
  })

  test('calls onToggleCache when offline and cached (remove)', async () => {
    const { ctx, getByText } = await renderWithProviders(
      <PlayerMenuItems
        rate={1}
        isCached
        visualState='cached'
        onShare={mockOnShare}
        onDetails={mockOnShowDetails}
        onShowSpeed={mockOnShowSpeed}
        onToggleCache={mockOnToggleCache}
        onOpenSoundSettings={mockOnOpenSoundSettings}
      />,
    )
    await act(async () => {
      isOnlineAtom(ctx, false)
    })
    fireEvent.press(getByText('Удалить из офлайн'))
    expect(mockOnToggleCache).toHaveBeenCalledTimes(1)
  })

  test('shows stop caching label when downloading', async () => {
    const { getByText } = await renderWithProviders(
      <PlayerMenuItems
        rate={1}
        onShare={mockOnShare}
        visualState='downloading'
        onDetails={mockOnShowDetails}
        onShowSpeed={mockOnShowSpeed}
        onToggleCache={mockOnToggleCache}
        onOpenSoundSettings={mockOnOpenSoundSettings}
      />,
    )
    expect(getByText('Остановить добавление в офлайн')).toBeTruthy()
  })

  test('shows remove from queue label when queued', async () => {
    const { getByText } = await renderWithProviders(
      <PlayerMenuItems
        rate={1}
        visualState='queued'
        onShare={mockOnShare}
        onDetails={mockOnShowDetails}
        onShowSpeed={mockOnShowSpeed}
        onToggleCache={mockOnToggleCache}
        onOpenSoundSettings={mockOnOpenSoundSettings}
      />,
    )
    expect(getByText('Убрать из очереди')).toBeTruthy()
  })

  test('stop caching stays enabled when offline', async () => {
    const { ctx, getByText } = await renderWithProviders(
      <PlayerMenuItems
        rate={1}
        onShare={mockOnShare}
        visualState='downloading'
        onDetails={mockOnShowDetails}
        onShowSpeed={mockOnShowSpeed}
        onToggleCache={mockOnToggleCache}
        onOpenSoundSettings={mockOnOpenSoundSettings}
      />,
    )
    await act(async () => {
      isOnlineAtom(ctx, false)
    })
    fireEvent.press(getByText('Остановить добавление в офлайн'))
    expect(mockOnToggleCache).toHaveBeenCalledTimes(1)
  })

  const renderMenuItems = (ctx: ReturnType<typeof createCtx>) =>
    renderWithProviders(
      <PlayerMenuItems
        rate={1}
        onShare={mockOnShare}
        visualState={CLOUD_STATE}
        onDetails={mockOnShowDetails}
        onShowSpeed={mockOnShowSpeed}
        onToggleCache={mockOnToggleCache}
        onOpenSoundSettings={mockOnOpenSoundSettings}
      />,
      { ctx },
    )

  describe('compact rows and per-item dividers', () => {
    const renderItems = (onRemoveFromPlaylist?: () => void) =>
      renderWithProviders(
        <PlayerMenuItems
          rate={1}
          onShare={mockOnShare}
          visualState={CLOUD_STATE}
          onDetails={mockOnShowDetails}
          onShowSpeed={mockOnShowSpeed}
          onToggleCache={mockOnToggleCache}
          onRemoveFromPlaylist={onRemoveFromPlaylist}
          onOpenSoundSettings={mockOnOpenSoundSettings}
        />,
      )

    const rowStyle = (title: string) => {
      const row = screen
        .getAllByRole('button')
        .find(button => within(button).queryByText(title) !== null)
      if (!row) throw new Error(`No player menu row titled ${title}`)

      return StyleSheet.flatten(row.props.style)
    }

    test('renders N-1 dividers between the default rows', async () => {
      await renderItems()

      expect(screen.getAllByTestId(DIVIDER_TEST_ID)).toHaveLength(4)
    })

    test('adds a divider when the removable row renders', async () => {
      await renderItems(jest.fn())

      expect(screen.getAllByTestId(DIVIDER_TEST_ID)).toHaveLength(5)
    })

    test('keeps dividers between rows when the cache row is hidden', async () => {
      const ctx = createCtx()
      sermonCachingEnabledAtom(ctx, false)

      await renderWithProviders(
        <PlayerMenuItems
          rate={1}
          onShare={mockOnShare}
          visualState={CLOUD_STATE}
          onDetails={mockOnShowDetails}
          onShowSpeed={mockOnShowSpeed}
          onToggleCache={mockOnToggleCache}
          onOpenSoundSettings={mockOnOpenSoundSettings}
        />,
        { ctx },
      )

      expect(screen.getAllByTestId(DIVIDER_TEST_ID)).toHaveLength(3)
    })

    test('draws dividers as symmetric hairlines in the theme text colour', async () => {
      await renderItems()

      const [divider] = screen.getAllByTestId(DIVIDER_TEST_ID)

      expect(divider).toHaveStyle({ marginLeft: 20, marginRight: 20, opacity: 0.15 })
    })

    test('keeps dividers outside the onboarding target wrappers', async () => {
      const { container } = await renderItems()

      const wrappers = container.queryAll(
        node => node.props.collapsable === false && node.props.accessibilityRole === undefined,
        { includeSelf: true },
      )

      expect(wrappers).toHaveLength(3)
      for (const wrapper of wrappers) {
        expect(wrapper.queryAll(node => node.props.accessibilityRole === 'button')).toHaveLength(1)
        expect(wrapper.queryAll(node => node.props.testID === DIVIDER_TEST_ID)).toHaveLength(0)
      }
    })

    test('gives rows without secondary text the compact single-line padding', async () => {
      await renderItems()

      expect(rowStyle('Подробнее')).toMatchObject({
        minHeight: MIN_TOUCH_TARGET,
        paddingHorizontal: 32,
        paddingVertical: COMPACT_ROW_PADDING_VERTICAL,
      })
    })

    test('keeps two-line padding on the row with secondary text', async () => {
      await renderItems()

      const style = rowStyle(SPEED_LABEL)

      expect(style).toMatchObject({
        paddingHorizontal: 32,
        paddingVertical: 28,
      })
      expect(style.minHeight).toBeUndefined()
    })
  })

  test('registers the details target rect while its tour step is active', async () => {
    mockMeasureInWindow(RECT)
    const ctx = createCtx()
    onboardingTourAtom(ctx, {
      deckIndex: 0,
      scenarioId: 'player-description',
      skippedDeckIndexes: [],
    })
    onboardingExitStepIndexAtom(ctx, 1)

    await renderMenuItems(ctx)

    await waitFor(() =>
      expect(Object.values(ctx.get(onboardingTargetRectsAtom)[DETAILS_TARGET_ID] ?? {})).toEqual([
        RECT,
      ]),
    )
  })

  test('registers the speed menu target rect while its tour step is active', async () => {
    mockMeasureInWindow(RECT)
    const ctx = createCtx()
    onboardingTourAtom(ctx, { deckIndex: 0, scenarioId: 'player-speed', skippedDeckIndexes: [] })
    onboardingExitStepIndexAtom(ctx, 1)

    await renderMenuItems(ctx)

    await waitFor(() =>
      expect(
        Object.values(ctx.get(onboardingTargetRectsAtom)['player-fullscreen.menu-speed'] ?? {}),
      ).toEqual([RECT]),
    )
  })

  test('registers the sound menu target rect while its tour step is active', async () => {
    mockMeasureInWindow(RECT)
    const ctx = createCtx()
    onboardingTourAtom(ctx, { deckIndex: 0, scenarioId: 'player-sound', skippedDeckIndexes: [] })
    onboardingExitStepIndexAtom(ctx, 1)

    await renderMenuItems(ctx)

    await waitFor(() =>
      expect(
        Object.values(ctx.get(onboardingTargetRectsAtom)['player-fullscreen.menu-sound'] ?? {}),
      ).toEqual([RECT]),
    )
  })
})

describe('<PlayerSpeedMenu>', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  const RATE_LIST: PlaybackRate[] = [0.75, 1, 1.25, 1.5, 2]

  test('shows all rates', async () => {
    const { getByText } = await renderWithProviders(
      <PlayerSpeedMenu currentRate={1} onBack={mockOnBack} onSelect={mockOnSelect} />,
    )
    for (const rate of RATE_LIST) expect(getByText(`${rate}x`)).toBeTruthy()
  })

  test('back button calls onBack', async () => {
    const { getByLabelText } = await renderWithProviders(
      <PlayerSpeedMenu currentRate={1} onBack={mockOnBack} onSelect={mockOnSelect} />,
    )
    fireEvent.press(getByLabelText('Назад'))
    expect(mockOnBack).toHaveBeenCalledTimes(1)
  })

  test('selecting a rate calls onSelect with that rate', async () => {
    const { getByText } = await renderWithProviders(
      <PlayerSpeedMenu currentRate={1} onBack={mockOnBack} onSelect={mockOnSelect} />,
    )
    fireEvent.press(getByText('1.5x'))
    expect(mockOnSelect).toHaveBeenCalledWith(1.5)
  })

  test('selecting current rate still calls onSelect', async () => {
    const { getByText } = await renderWithProviders(
      <PlayerSpeedMenu currentRate={1} onBack={mockOnBack} onSelect={mockOnSelect} />,
    )
    fireEvent.press(getByText('1x'))
    expect(mockOnSelect).toHaveBeenCalledWith(1)
  })

  test('active rate row has selected state', async () => {
    const { getByLabelText } = await renderWithProviders(
      <PlayerSpeedMenu currentRate={1} onBack={mockOnBack} onSelect={mockOnSelect} />,
    )
    const activeRow = getByLabelText('Скорость 1x')
    expect(activeRow).toBeSelected()

    const inactiveRow = getByLabelText('Скорость 1.5x')
    expect(inactiveRow).not.toBeSelected()
  })

  test('renders N-1 dividers between the speed rows', async () => {
    await renderWithProviders(
      <PlayerSpeedMenu currentRate={1} onBack={mockOnBack} onSelect={mockOnSelect} />,
    )

    expect(screen.getAllByTestId(DIVIDER_TEST_ID)).toHaveLength(5)
  })

  test('gives speed rows the compact single-line padding', async () => {
    await renderWithProviders(
      <PlayerSpeedMenu currentRate={1} onBack={mockOnBack} onSelect={mockOnSelect} />,
    )

    const style = StyleSheet.flatten(screen.getByLabelText('Скорость 1x').props.style)

    expect(style).toMatchObject({
      minHeight: MIN_TOUCH_TARGET,
      paddingVertical: COMPACT_ROW_PADDING_VERTICAL,
    })
  })

  test('marks the active rate with the shared leading check icon', async () => {
    await renderWithProviders(
      <PlayerSpeedMenu currentRate={1} onBack={mockOnBack} onSelect={mockOnSelect} />,
    )

    expect(mockIoniconsSpy).toHaveBeenCalledWith(expect.objectContaining({ name: 'checkmark' }))
  })
})

describe('<PlayerMenu> web Tab trap', () => {
  test('Tab on the last menu item wraps to the first and keeps the menu open', async () => {
    mockOnClose.mockClear()
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    try {
      await renderMenu()
      const first = { focus: jest.fn() }
      const last = { focus: jest.fn() }
      const container = {
        contains: (target: unknown) => target === container || target === first || target === last,
        querySelectorAll: jest.fn(() => [first, last]),
      }
      await act(async () => {
        mockArrowFocusResult.current?.menuProps.ref(container)
      })
      first.focus.mockClear()
      const tab = createKeyEvent({ key: 'Tab', target: last })
      await act(async () => {
        mockArrowFocusResult.current?.menuProps.onKeyDown(tab)
      })

      expect(first.focus).toHaveBeenCalledTimes(1)
      expect(tab.preventDefault).toHaveBeenCalledTimes(1)
      expect(mockOnClose).not.toHaveBeenCalled()
      expect(screen.getByText(SHARE_TILE_LABEL)).toBeTruthy()
    } finally {
      restorePlatform.restore()
    }
  })
})

describe('<PlayerMenu> vertical edge insets', () => {
  const renderItems = () =>
    renderWithProviders(
      <PlayerMenuItems
        rate={1}
        onShare={mockOnShare}
        visualState={CLOUD_STATE}
        onDetails={mockOnShowDetails}
        onShowSpeed={mockOnShowSpeed}
        onToggleCache={mockOnToggleCache}
        onOpenSoundSettings={mockOnOpenSoundSettings}
      />,
    )

  const rowStyle = (title: string) => {
    const row = screen
      .getAllByRole('button')
      .find(button => within(button).queryByText(title) !== null)
    if (!row) throw new Error(`No player menu row titled ${title}`)

    return StyleSheet.flatten(row.props.style)
  }

  const tileStyle = (label: string) => {
    const tile = screen
      .getAllByRole('button')
      .find(button => within(button).queryByText(label) !== null)
    if (!tile) throw new Error(`No player menu tile labelled ${label}`)

    return StyleSheet.flatten(tile.props.style)
  }

  test('drops the bottom padding on the last row only', async () => {
    await renderItems()

    expect(rowStyle('Подробнее')).toMatchObject({ paddingVertical: COMPACT_ROW_PADDING_VERTICAL })
    expect(rowStyle('Подробнее').paddingTop).toBeUndefined()
    expect(rowStyle('Настройки звука')).toMatchObject({
      paddingBottom: 0,
      paddingVertical: COMPACT_ROW_PADDING_VERTICAL,
    })
  })

  test('gives the grid no top padding while keeping its bottom divider spacing', async () => {
    await renderItems()

    expect(tileStyle(SHARE_TILE_LABEL)).toMatchObject({ paddingBottom: 32, paddingTop: 0 })
  })

  test('drops the top padding on the first speed row and the bottom on the last', async () => {
    await renderWithProviders(
      <PlayerSpeedMenu currentRate={1} onBack={mockOnBack} onSelect={mockOnSelect} />,
    )

    const style = (label: string) => StyleSheet.flatten(screen.getByLabelText(label).props.style)

    expect(style('Назад')).toMatchObject({
      paddingTop: 0,
      paddingVertical: COMPACT_ROW_PADDING_VERTICAL,
    })
    expect(style('Скорость 2x')).toMatchObject({
      paddingBottom: 0,
      paddingVertical: COMPACT_ROW_PADDING_VERTICAL,
    })
  })
})
