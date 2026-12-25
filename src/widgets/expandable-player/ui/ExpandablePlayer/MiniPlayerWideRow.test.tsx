import { createCtx, type Ctx } from '@reatom/framework'
import { act, fireEvent, screen, waitFor } from '@testing-library/react-native'
import { type ReactNode } from 'react'
import { Platform, type StyleProp, type TextStyle } from 'react-native'
import { type TestInstance } from 'test-renderer'
import { UNAVAILABLE_TAB_MESSAGE, UNAVAILABLE_TAB_TITLE } from 'widgets/tab-bar/ui/useTabPress'
import { isPlayerExpandedAtom, PlayerControlsSize } from 'entities/player'
import { type PlaylistData } from 'entities/playlist'
import { type AudioPlayerData } from 'entities/sermon'
import { isKeyboardFocusAtom } from 'shared/lib/focus-visibility/isKeyboardFocus'
import { installFakePointerMedia } from 'shared/lib/testing'
import { mockMeasureInWindow } from 'shared/mocks/measure'
import { renderWithProviders } from 'shared/mocks/renderWithProviders'
import { showInfo } from 'shared/model/info-dialog'
import { COLORS, DarkTheme, FONT_SIZES, LightTheme, useTheme } from 'shared/ui/theme'
import { NO_PLAYLIST_MESSAGE, NO_PLAYLIST_TITLE } from '../../lib/noPlaylistInfo'
import { playerFocusRequestAtom } from '../../model/playerFocusRequest'
import { queuePagerPageAtom, queuePagerProgressSv } from '../../model/queuePagerState'
import { showDetailsAtom } from '../../model/showDetailsAtom'
import { showPlaylistAtom } from '../../model/showPlaylistAtom'
import { showSoundSettingsAtom } from '../../model/showSoundSettingsAtom'
import { MiniPlayerWideRow } from './MiniPlayerWideRow'
import { createMiniStyles } from './miniStyles'
import { MINI_WIDE_ACTION_ICON_SIZE, WIDE_SKIP_GLYPH_SIZE } from './miniWideStyles'

const ADD_TO_FAVORITES_LABEL = 'Добавить в избранное'
const REMOVE_FROM_FAVORITES_LABEL = 'Убрать из избранного'
const TEXT_SERMON_LABEL = 'Текст проповеди'
const MENU_LABEL = 'Меню плеера'
const OPEN_PLAYLIST_LABEL = 'Открыть плейлист'
const EXPAND_PLAYER_LABEL = 'Развернуть плеер'
const EXPAND_ICON = `Ionicons:chevron-up:${FONT_SIZES.xl}`
const DETAILS_LABEL = 'Подробнее'
const SOUND_SETTINGS_LABEL = 'Настройки звука'
const SHARE_MENU_TEXT = 'Поделиться проповедью'
const SHARE_COPY_TEXT = 'Копировать ссылку'
const MODAL_BACKDROP_TEST_ID = 'modal-backdrop'
const REPEAT_OFF_LABEL = 'Повтор: выключен'
const PREV_LABEL = 'Предыдущая проповедь'
const NEXT_LABEL = 'Следующая проповедь'
const PLAY_LABEL = 'Воспроизвести'
const DROPDOWN_TEST_ID = 'anchored-dropdown'
const TRANSPORT_CLUSTER_TEST_ID = 'mini-transport-cluster'
const ARTWORK_URL = 'https://example.com/artwork.jpg'
// Icon mock surface: family:name:size. The menu and the text placeholder must use
// the same size as the queue burger, so the cluster reads as one control row.
const MENU_ICON = `MaterialCommunityIcons:dots-horizontal:${FONT_SIZES.xl}`
const VERTICAL_MENU_ICON = `Entypo:dots-three-vertical:${FONT_SIZES.xl}`
const TEXT_ICON = `Ionicons:document-text-outline:${FONT_SIZES.xl}`
const QUEUE_ICON = `Entypo:list:${FONT_SIZES.xl}`
const RECT = { height: 36, width: 36, x: 100, y: 200 }
// The wide row renders the full fixed toolbar whatever the window width: the
// layout switch (compact below the wide threshold) happens higher up, so the row
// itself has no width-dependent hiding.
const WIDEST = 1024
const WIDE_WINDOW_WIDTHS = [768, 900, 1124, 1440]
// Even a window narrower than the 600pt content column gets the full toolbar,
// because this row is only mounted in the wide layout.
const NARROW_CHROME_WINDOW = 557

let mockWindowWidth = WIDEST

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
    OnboardingTarget: ({ children, id }: { children?: ReactNode; id?: string }) => (
      <>
        {id === undefined ? null : <Text>{`ONBOARDING_TARGET:${id}`}</Text>}
        {children}
      </>
    ),
  }
})

jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({
  __esModule: true,
  default: () => ({ fontScale: 1, height: 800, width: mockWindowWidth }),
}))

// Icon surface for order/size assertions: renders the family, glyph name and the
// size the component passed, so tests can prove horizontal dots and equal sizing.
jest.mock('@expo/vector-icons', () => {
  const { Text } = jest.requireActual('react-native')
  const createIcon = (family: string) => {
    const MockIcon = ({
      name,
      size,
      style,
    }: {
      name: string
      size?: number
      style?: StyleProp<TextStyle>
    }) => <Text style={style}>{`${family}:${name}:${String(size)}`}</Text>
    MockIcon.displayName = `Mock${family}`
    return MockIcon
  }

  return {
    Entypo: createIcon('Entypo'),
    Ionicons: createIcon('Ionicons'),
    MaterialCommunityIcons: createIcon('MaterialCommunityIcons'),
  }
})

const AUDIO: AudioPlayerData = {
  artist: 'Автор',
  artwork: ARTWORK_URL,
  audioUrl: 'https://example.com/audio.mp3',
  id: 'sermon-1',
  title: 'Проповедь',
}

const mockToggleFavorite = jest.fn()
const mockUseFavoriteSermon = jest.fn()
const mockSnapshotMembership = jest.fn()
const mockDropdownProps = jest.fn()
const mockPlayerMenuProps = jest.fn()
const mockRepeatToggleProps = jest.fn()
const mockTransportProps = jest.fn()

// The icon tints of the pill's transport must follow the active theme, exactly
// like the compact pill's play button. Mocking the hook pins the theme instead
// of depending on the test runner's color scheme.
jest.mock('shared/ui/theme', () => {
  const actual = jest.requireActual('shared/ui/theme')

  return { ...actual, useTheme: jest.fn() }
})

const mockUseTheme = jest.mocked(useTheme)
const DARK_CONTEXT = { currentTheme: DarkTheme, isLight: false, themeMode: 'dark' } as const
const LIGHT_CONTEXT = { currentTheme: LightTheme, isLight: true, themeMode: 'light' } as const

jest.mock('shared/model/info-dialog', () => ({ showInfo: jest.fn() }))

const mockedShowInfo = showInfo as jest.MockedFunction<typeof showInfo>

jest.mock('entities/playlist', () => ({
  useFavoriteSermon: () => mockUseFavoriteSermon(),
}))

jest.mock('entities/player', () => {
  const { action, atom } = jest.requireActual('@reatom/framework')
  const { Pressable, Text } = jest.requireActual('react-native')
  const { PlayerControlButton } = jest.requireActual(
    'entities/player/ui/control-button/control-button',
  )
  const { PlayerControlButtonType } = jest.requireActual(
    'entities/player/ui/control-button/control-button.types',
  )
  // The open action mirrors the real one: the sheet atom flips a microtask after
  // the call, so a handler that fire-and-forgets it would show the overlay first.
  const mockIsPlayerExpandedAtom = atom(false, 'mockIsPlayerExpandedAtom')

  return {
    closePlayerSheetAction: action(
      (ctx: Ctx) => mockIsPlayerExpandedAtom(ctx, false),
      'mockClosePlayerSheet',
    ),
    isPlayerExpandedAtom: mockIsPlayerExpandedAtom,
    isSyntheticPlaylist: jest.requireActual('entities/player/lib/isSyntheticPlaylist')
      .isSyntheticPlaylist,
    openPlayerSheetAction: action(async (ctx: Ctx) => {
      await Promise.resolve()
      mockIsPlayerExpandedAtom(ctx, true)
    }, 'mockOpenPlayerSheet'),
    PlayerControlButtonType,
    PlayerControlsSize: { Small: 20 },
    PlayerRepeatToggle: (props: { inactiveColor?: string; size?: number }) => {
      mockRepeatToggleProps(props)

      return (
        <Pressable accessibilityRole='button' accessibilityLabel='Повтор: выключен'>
          <Text>repeat</Text>
        </Pressable>
      )
    },
    SermonPlayerControls: ({
      color,
      excludeButtons = [],
      prevNextSize,
      size,
    }: {
      color?: string
      excludeButtons?: string[]
      prevNextSize?: number
      size?: number
    }) => {
      mockTransportProps({ color, prevNextSize, size })

      return (
        <>
          {!excludeButtons.includes(PlayerControlButtonType.Prev) && (
            <PlayerControlButton type={PlayerControlButtonType.Prev} />
          )}
          <PlayerControlButton type={PlayerControlButtonType.Play} />
          {!excludeButtons.includes(PlayerControlButtonType.Next) && (
            <PlayerControlButton type={PlayerControlButtonType.Next} />
          )}
        </>
      )
    },
  }
})

jest.mock('../../model/showDetailsAtom', () => {
  const { atom } = jest.requireActual('@reatom/framework')

  return { showDetailsAtom: atom(false, 'mockShowDetailsAtom') }
})

jest.mock('../../model/showSoundSettingsAtom', () => {
  const { atom } = jest.requireActual('@reatom/framework')

  return { showSoundSettingsAtom: atom(false, 'mockShowSoundSettingsAtom') }
})

jest.mock('../FullscreenContent/useAudioCacheState', () => ({
  useAudioCacheState: () => ({
    handleToggleCache: jest.fn(),
    isCached: false,
    isQueued: false,
    visualState: 'cloud',
  }),
}))

jest.mock('../FullscreenContent/usePlaylistRemoval', () => ({
  usePlaylistRemoval: () => ({
    canRemoveFromPlaylist: false,
    confirmDialog: null,
    dialog: null,
    requestRemove: jest.fn(),
    snapshotMembership: mockSnapshotMembership,
  }),
}))

jest.mock('../PlayerMenu/PlayerMenu', () => {
  const { Pressable: RNPressable, Text: RNText } = jest.requireActual('react-native')

  return {
    PlayerMenu: (props: {
      onClose: () => void
      onOpenSoundSettings: () => void
      onShare: () => void
      onShowDetails: () => void
      variant?: string
    }) => {
      mockPlayerMenuProps(props)

      return (
        <>
          <RNPressable
            onPress={() => {
              props.onShowDetails()
              props.onClose()
            }}
          >
            <RNText>{DETAILS_LABEL}</RNText>
          </RNPressable>
          <RNPressable
            onPress={() => {
              props.onOpenSoundSettings()
              props.onClose()
            }}
          >
            <RNText>{SOUND_SETTINGS_LABEL}</RNText>
          </RNPressable>
          <RNPressable
            onPress={() => {
              props.onShare()
              props.onClose()
            }}
          >
            <RNText>{SHARE_MENU_TEXT}</RNText>
          </RNPressable>
        </>
      )
    },
  }
})

jest.mock('react-native-qrcode-svg', () => {
  const { View } = jest.requireActual('react-native')
  return { __esModule: true, default: () => <View /> }
})

jest.mock('shared/ui/menu', () => {
  const { View: RNView } = jest.requireActual('react-native')

  return {
    AnchoredDropdown: (props: { children: ReactNode; visible: boolean }) => {
      mockDropdownProps(props)

      return props.visible ? <RNView testID={DROPDOWN_TEST_ID}>{props.children}</RNView> : null
    },
  }
})

// The track block draws the marquee through MovingText; a plain Text keeps the
// emitted tree readable so render order can be asserted positionally.
jest.mock('shared/ui', () => {
  const actual = jest.requireActual('shared/ui')
  const { Text } = jest.requireActual('react-native')

  return {
    ...actual,
    MovingText: (props: { text?: string }) => <Text>{props.text}</Text>,
  }
})

const renderRow = (ctx = createCtx(), playlist: null | PlaylistData = null) =>
  renderWithProviders(
    <MiniPlayerWideRow
      audio={AUDIO}
      playlist={playlist}
      miniStyles={createMiniStyles(LightTheme)}
    />,
    { ctx },
  )

// Depth-first render order: the row must read in the visual order the user sees.
const findNodeIndex = (predicate: (node: TestInstance) => boolean) =>
  (screen.root?.queryAll(() => true) ?? []).findIndex(predicate)

const findIndexByLabel = (label: string) =>
  findNodeIndex(node => node.props.accessibilityLabel === label)

const findIndexByText = (text: string) => findNodeIndex(node => node.props.children === text)

const findIndexByArtwork = () => findNodeIndex(node => node.props.testID === 'mini-artwork-slot')
const findIndexByTitleSlot = () => findNodeIndex(node => node.props.testID === 'mini-title-slot')

const expectAscending = (positions: number[]) => {
  expect(positions).not.toContain(-1)
  expect(positions).toEqual([...positions].sort((left, right) => left - right))
}

describe('<MiniPlayerWideRow>', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockWindowWidth = WIDEST
    mockUseTheme.mockReturnValue(DARK_CONTEXT)
    mockUseFavoriteSermon.mockReturnValue({
      isFavorite: false,
      toggleFavorite: mockToggleFavorite,
    })
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  test('renders repeat, transport, favorite, text and menu controls', async () => {
    const { getByLabelText, getByRole } = await renderRow()

    expect(getByRole('button', { name: REPEAT_OFF_LABEL })).toBeTruthy()
    expect(getByRole('button', { name: PREV_LABEL })).toBeTruthy()
    expect(getByRole('button', { name: PLAY_LABEL })).toBeTruthy()
    expect(getByRole('button', { name: NEXT_LABEL })).toBeTruthy()
    expect(getByLabelText(ADD_TO_FAVORITES_LABEL)).toBeTruthy()
    expect(getByLabelText(TEXT_SERMON_LABEL)).toBeTruthy()
    expect(getByLabelText(MENU_LABEL)).toBeTruthy()
  })

  test('themes the transport glyphs and the repeat toggle from the dark theme', async () => {
    await renderRow()

    expect(mockTransportProps).toHaveBeenCalledWith(
      expect.objectContaining({ color: DarkTheme.text }),
    )
    expect(mockRepeatToggleProps).toHaveBeenCalledWith(
      expect.objectContaining({ inactiveColor: DarkTheme.text }),
    )
  })

  test('themes the transport glyphs and the repeat toggle from the light theme', async () => {
    mockUseTheme.mockReturnValue(LIGHT_CONTEXT)

    await renderRow()

    expect(mockTransportProps).toHaveBeenCalledWith(
      expect.objectContaining({ color: LightTheme.text }),
    )
    expect(mockRepeatToggleProps).toHaveBeenCalledWith(
      expect.objectContaining({ inactiveColor: LightTheme.text }),
    )
  })

  test('repeat and favorite share the calibrated icon size', async () => {
    const { getByText } = await renderRow()

    expect(mockRepeatToggleProps).toHaveBeenCalledWith(
      expect.objectContaining({ size: MINI_WIDE_ACTION_ICON_SIZE }),
    )
    expect(getByText(`Ionicons:heart-outline:${MINI_WIDE_ACTION_ICON_SIZE}`)).toBeTruthy()
  })

  test('prev/next sit between the base and play/pause glyph sizes', async () => {
    await renderRow()

    expect(mockTransportProps).toHaveBeenCalledWith(
      expect.objectContaining({
        prevNextSize: WIDE_SKIP_GLYPH_SIZE,
        size: PlayerControlsSize.Small,
      }),
    )
    expect(WIDE_SKIP_GLYPH_SIZE).toBeGreaterThan(PlayerControlsSize.Small)
    expect(WIDE_SKIP_GLYPH_SIZE).toBeLessThan(PlayerControlsSize.Small * 2)
  })

  test('toggles the favorite from the heart button', async () => {
    const { getByLabelText } = await renderRow()

    fireEvent.press(getByLabelText(ADD_TO_FAVORITES_LABEL))

    expect(mockToggleFavorite).toHaveBeenCalledTimes(1)
  })

  test('shows the remove label when the sermon is already a favorite', async () => {
    mockUseFavoriteSermon.mockReturnValue({
      isFavorite: true,
      toggleFavorite: mockToggleFavorite,
    })

    const { getByLabelText } = await renderRow()

    expect(getByLabelText(REMOVE_FROM_FAVORITES_LABEL)).toBeTruthy()
  })

  test('opens the anchored portal with the anchored PlayerMenu on the ⋯ press', async () => {
    mockMeasureInWindow(RECT)
    const { getByLabelText, getByText } = await renderRow()

    expect(mockDropdownProps).toHaveBeenCalledWith(expect.objectContaining({ visible: false }))

    await act(async () => {
      fireEvent.press(getByLabelText(MENU_LABEL))
    })

    expect(mockSnapshotMembership).toHaveBeenCalledTimes(1)
    expect(mockDropdownProps).toHaveBeenLastCalledWith(
      expect.objectContaining({ anchor: RECT, placement: 'above', visible: true }),
    )
    expect(mockPlayerMenuProps).toHaveBeenLastCalledWith(
      expect.objectContaining({ variant: 'anchored' }),
    )
    expect(getByText(DETAILS_LABEL)).toBeTruthy()
  })

  test('share item from the mini menu opens the share modal and the backdrop closes it', async () => {
    mockMeasureInWindow(RECT)
    const { getByLabelText, getByTestId, getByText, queryByText } = await renderRow()

    await act(async () => {
      fireEvent.press(getByLabelText(MENU_LABEL))
    })
    await act(async () => {
      fireEvent.press(getByText(SHARE_MENU_TEXT))
    })

    await waitFor(() => expect(getByText(SHARE_COPY_TEXT)).toBeTruthy())
    expect(getByText(SHARE_MENU_TEXT)).toBeTruthy()

    await act(async () => {
      fireEvent.press(getByTestId(MODAL_BACKDROP_TEST_ID))
    })

    expect(queryByText(SHARE_COPY_TEXT)).toBeNull()
  })

  test('hands the ⋯ button ref to the portal so the popover re-measures on resize', async () => {
    mockMeasureInWindow(RECT)
    const { getByLabelText } = await renderRow()

    await act(async () => {
      fireEvent.press(getByLabelText(MENU_LABEL))
    })

    expect(mockDropdownProps).toHaveBeenLastCalledWith(
      expect.objectContaining({
        anchorRef: expect.objectContaining({ current: expect.anything() }),
      }),
    )
  })

  test('shows the coming-soon dialog from the text button', async () => {
    const { getByLabelText } = await renderRow()

    const textButton = getByLabelText(TEXT_SERMON_LABEL)

    expect(textButton).not.toBeDisabled()
    expect(textButton).toHaveStyle({ opacity: 0.5 })
    fireEvent.press(textButton)
    expect(mockedShowInfo).toHaveBeenCalledWith(UNAVAILABLE_TAB_MESSAGE, UNAVAILABLE_TAB_TITLE)
  })

  test('details expands the player first, then shows the details sheet', async () => {
    mockMeasureInWindow(RECT)
    const ctx = createCtx()
    const order: string[] = []
    ctx.subscribe(isPlayerExpandedAtom, expanded => {
      if (expanded) order.push('expand')
    })
    ctx.subscribe(showDetailsAtom, shown => {
      if (shown) order.push('details')
    })
    queuePagerPageAtom(ctx, 'history')
    queuePagerProgressSv.value = 1
    const { getByLabelText, getByText } = await renderRow(ctx)

    await act(async () => {
      fireEvent.press(getByLabelText(MENU_LABEL))
    })
    await act(async () => {
      fireEvent.press(getByText(DETAILS_LABEL))
    })

    expect(order).toEqual(['expand', 'details'])
    expect(ctx.get(isPlayerExpandedAtom)).toBe(true)
    expect(ctx.get(showDetailsAtom)).toBe(true)
    expect(ctx.get(queuePagerPageAtom)).toBe('queue')
    expect(queuePagerProgressSv.value).toBe(0)
    queuePagerProgressSv.value = 0
  })

  test('sound settings expands the player first, then shows the sound sheet', async () => {
    mockMeasureInWindow(RECT)
    const ctx = createCtx()
    const order: string[] = []
    ctx.subscribe(isPlayerExpandedAtom, expanded => {
      if (expanded) order.push('expand')
    })
    ctx.subscribe(showSoundSettingsAtom, shown => {
      if (shown) order.push('sound-settings')
    })
    const { getByLabelText, getByText } = await renderRow(ctx)

    await act(async () => {
      fireEvent.press(getByLabelText(MENU_LABEL))
    })
    await act(async () => {
      fireEvent.press(getByText(SOUND_SETTINGS_LABEL))
    })

    expect(order).toEqual(['expand', 'sound-settings'])
    expect(ctx.get(isPlayerExpandedAtom)).toBe(true)
    expect(ctx.get(showSoundSettingsAtom)).toBe(true)
  })

  test('renders the queue burger in the wide row', async () => {
    const { getByLabelText } = await renderRow()

    expect(getByLabelText(OPEN_PLAYLIST_LABEL)).toBeTruthy()
  })

  test('expands the player with the inline queue open from the burger', async () => {
    const ctx = createCtx()
    const { getByLabelText } = await renderRow(ctx)

    await act(async () => {
      fireEvent.press(getByLabelText(OPEN_PLAYLIST_LABEL))
    })

    expect(ctx.get(isPlayerExpandedAtom)).toBe(true)
    expect(ctx.get(showPlaylistAtom)).toBe(true)
  })

  describe('queue burger availability', () => {
    const SYNTHETIC_PLAYLIST: PlaylistData = {
      artwork: null,
      id: AUDIO.id,
      sermons: [AUDIO],
      title: AUDIO.title,
    }

    test('explains the missing playlist instead of opening the queue', async () => {
      const ctx = createCtx()
      const { getByLabelText, getByText } = await renderRow(ctx, SYNTHETIC_PLAYLIST)
      const burger = getByLabelText(OPEN_PLAYLIST_LABEL)

      expect(burger).toBeDisabled()

      fireEvent.press(burger)

      expect(mockedShowInfo).toHaveBeenCalledWith(NO_PLAYLIST_MESSAGE, NO_PLAYLIST_TITLE)
      expect(ctx.get(showPlaylistAtom)).toBe(false)
      expect(getByText(QUEUE_ICON)).toHaveStyle({ color: COLORS.disabled })
    })

    test('opens the queue for a real playlist without an info dialog', async () => {
      const realPlaylist: PlaylistData = {
        ...SYNTHETIC_PLAYLIST,
        id: 'playlist-1',
        sermons: [],
      }
      const ctx = createCtx()
      const { getByLabelText, getByText } = await renderRow(ctx, realPlaylist)

      expect(getByLabelText(OPEN_PLAYLIST_LABEL)).not.toBeDisabled()

      await act(async () => {
        fireEvent.press(getByLabelText(OPEN_PLAYLIST_LABEL))
      })

      expect(ctx.get(isPlayerExpandedAtom)).toBe(true)
      expect(ctx.get(showPlaylistAtom)).toBe(true)
      expect(mockedShowInfo).not.toHaveBeenCalled()
      expect(getByText(QUEUE_ICON)).not.toHaveStyle({ color: COLORS.disabled })
    })

    test('keeps the burger enabled when no playlist is known', async () => {
      const { getByLabelText } = await renderRow()

      expect(getByLabelText(OPEN_PLAYLIST_LABEL)).not.toBeDisabled()
    })
  })

  describe('expand player chevron (non-touch platforms)', () => {
    let restorePlatform: (() => void) | undefined
    let isTvSpy: jest.SpyInstance

    beforeEach(() => {
      isTvSpy = jest.spyOn(Platform, 'isTV', 'get').mockReturnValue(false)
    })

    afterEach(() => {
      restorePlatform?.()
      restorePlatform = undefined
      isTvSpy.mockRestore()
    })

    const enterTV = () => {
      restorePlatform = jest.replaceProperty(Platform, 'OS', 'android').restore
      isTvSpy.mockReturnValue(true)
    }

    test('renders the chevron-up right of the playlist burger on a TV', async () => {
      enterTV()
      const ctx = createCtx()
      const { getByLabelText, getByText } = await renderRow(ctx)

      expect(getByLabelText(EXPAND_PLAYER_LABEL)).toBeTruthy()
      expect(getByText(EXPAND_ICON)).toBeTruthy()
      expect(getByText('ONBOARDING_TARGET:player.mini-expand')).toBeTruthy()
      expectAscending([
        findIndexByLabel(OPEN_PLAYLIST_LABEL),
        findIndexByLabel(EXPAND_PLAYER_LABEL),
      ])
    })

    test('expands the fullscreen player without opening the queue', async () => {
      enterTV()
      const ctx = createCtx()
      const { getByLabelText } = await renderRow(ctx)

      await act(async () => {
        fireEvent.press(getByLabelText(EXPAND_PLAYER_LABEL))
      })

      expect(ctx.get(isPlayerExpandedAtom)).toBe(true)
      expect(ctx.get(showPlaylistAtom)).toBe(false)
    })

    test('keyboard activation of the expand chevron requests play/pause focus', async () => {
      restorePlatform = jest.replaceProperty(Platform, 'OS', 'web').restore
      const ctx = createCtx()
      isKeyboardFocusAtom(ctx, true)
      const { getByLabelText } = await renderRow(ctx)

      await act(async () => {
        fireEvent.press(getByLabelText(EXPAND_PLAYER_LABEL))
      })

      expect(ctx.get(playerFocusRequestAtom)).toBe('playPause')
    })

    test('pointer activation of the expand chevron requests no autofocus', async () => {
      restorePlatform = jest.replaceProperty(Platform, 'OS', 'web').restore
      const ctx = createCtx()
      isKeyboardFocusAtom(ctx, false)
      const { getByLabelText } = await renderRow(ctx)

      await act(async () => {
        fireEvent.press(getByLabelText(EXPAND_PLAYER_LABEL))
      })

      expect(ctx.get(playerFocusRequestAtom)).toBeNull()
    })

    test('renders the chevron-up on desktop web', async () => {
      restorePlatform = jest.replaceProperty(Platform, 'OS', 'web').restore
      const { getByLabelText } = await renderRow()

      expect(getByLabelText(EXPAND_PLAYER_LABEL)).toBeTruthy()
    })

    test('renders the chevron-up on a desktop with a touchscreen', async () => {
      restorePlatform = jest.replaceProperty(Platform, 'OS', 'web').restore
      const originalNavigator = globalThis.navigator
      const originalWindow = globalThis.window
      Object.defineProperty(globalThis, 'navigator', {
        configurable: true,
        value: { maxTouchPoints: 5 },
      })
      Object.defineProperty(globalThis, 'window', {
        configurable: true,
        value: { matchMedia: (query: string) => ({ matches: query === '(pointer: fine)' }) },
        writable: true,
      })
      try {
        const { getByLabelText } = await renderRow()

        expect(getByLabelText(EXPAND_PLAYER_LABEL)).toBeTruthy()
      } finally {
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

    test('hides the chevron-up on a touch web browser', async () => {
      restorePlatform = jest.replaceProperty(Platform, 'OS', 'web').restore
      const originalWindow = globalThis.window
      Object.defineProperty(globalThis, 'window', {
        configurable: true,
        value: { matchMedia: () => ({ matches: false }) },
        writable: true,
      })
      try {
        const { queryByLabelText } = await renderRow()

        expect(queryByLabelText(EXPAND_PLAYER_LABEL)).toBeNull()
      } finally {
        Object.defineProperty(globalThis, 'window', {
          configurable: true,
          value: originalWindow,
          writable: true,
        })
      }
    })

    test('flips the chevron-up live when the primary pointer switches both ways', async () => {
      restorePlatform = jest.replaceProperty(Platform, 'OS', 'web').restore
      const media = installFakePointerMedia({ fine: true, hover: true })
      try {
        const { getByLabelText, queryByLabelText } = await renderRow()

        expect(getByLabelText(EXPAND_PLAYER_LABEL)).toBeTruthy()

        await act(async () => {
          media.set({ fine: false, hover: false })
        })
        expect(queryByLabelText(EXPAND_PLAYER_LABEL)).toBeNull()

        await act(async () => {
          media.set({ fine: true, hover: true })
        })
        expect(getByLabelText(EXPAND_PLAYER_LABEL)).toBeTruthy()
      } finally {
        media.restore()
      }
    })

    test('hides the chevron-up on a touch Android phone', async () => {
      restorePlatform = jest.replaceProperty(Platform, 'OS', 'android').restore
      const { queryByLabelText } = await renderRow()

      expect(queryByLabelText(EXPAND_PLAYER_LABEL)).toBeNull()
    })

    test('hides the chevron-up on iOS', async () => {
      restorePlatform = jest.replaceProperty(Platform, 'OS', 'ios').restore
      const { queryByLabelText } = await renderRow()

      expect(queryByLabelText(EXPAND_PLAYER_LABEL)).toBeNull()
    })
  })

  test.each(WIDE_WINDOW_WIDTHS)(
    'places the full toolbar in transport, track, menu order at a %ipt window',
    async windowWidth => {
      mockWindowWidth = windowWidth
      await renderRow()

      expectAscending([
        findIndexByLabel(REPEAT_OFF_LABEL),
        findIndexByLabel(PREV_LABEL),
        findIndexByLabel(PLAY_LABEL),
        findIndexByLabel(NEXT_LABEL),
        findIndexByLabel(ADD_TO_FAVORITES_LABEL),
        findIndexByArtwork(),
        findIndexByTitleSlot(),
        findIndexByLabel(MENU_LABEL),
        findIndexByLabel(TEXT_SERMON_LABEL),
        findIndexByLabel(OPEN_PLAYLIST_LABEL),
      ])
    },
  )

  test('draws the wide right cluster as menu, text icon and burger, in that order', async () => {
    await renderRow()

    expectAscending([
      findIndexByArtwork(),
      findIndexByTitleSlot(),
      findIndexByText(MENU_ICON),
      findIndexByText(TEXT_ICON),
      findIndexByText(QUEUE_ICON),
    ])
  })

  test('uses horizontal menu dots and a document-text glyph sized like their neighbours', async () => {
    const { getByText, queryByText } = await renderRow()

    expect(getByText(MENU_ICON)).toBeTruthy()
    expect(queryByText(VERTICAL_MENU_ICON)).toBeNull()
    expect(getByText(TEXT_ICON)).toBeTruthy()
    // The same FONT_SIZES.xl size appears in all three icon strings above.
    expect(getByText(QUEUE_ICON)).toBeTruthy()
  })

  test('keeps the full toolbar at a window narrower than the content column', async () => {
    mockWindowWidth = NARROW_CHROME_WINDOW
    const { getByLabelText, getByTestId } = await renderRow()

    expectAscending([
      findIndexByLabel(REPEAT_OFF_LABEL),
      findIndexByLabel(PREV_LABEL),
      findIndexByLabel(PLAY_LABEL),
      findIndexByLabel(NEXT_LABEL),
      findIndexByLabel(ADD_TO_FAVORITES_LABEL),
      findIndexByArtwork(),
      findIndexByTitleSlot(),
      findIndexByLabel(MENU_LABEL),
      findIndexByLabel(TEXT_SERMON_LABEL),
      findIndexByLabel(OPEN_PLAYLIST_LABEL),
    ])
    expect(getByLabelText(TEXT_SERMON_LABEL)).toBeTruthy()
    expect(getByLabelText(MENU_LABEL)).toBeTruthy()
    expect(getByLabelText(OPEN_PLAYLIST_LABEL)).toBeTruthy()
    expect(getByTestId(TRANSPORT_CLUSTER_TEST_ID)).not.toHaveStyle({ marginLeft: 'auto' })
  })

  describe('full toolbar across the wide range', () => {
    test.each(WIDE_WINDOW_WIDTHS)('keeps every control at a %ipt window', async windowWidth => {
      mockWindowWidth = windowWidth
      const { getByLabelText, getByTestId } = await renderRow()

      expect(getByLabelText(TEXT_SERMON_LABEL)).toBeTruthy()
      expect(getByLabelText(MENU_LABEL)).toBeTruthy()
      expect(getByLabelText(OPEN_PLAYLIST_LABEL)).toBeTruthy()
      expect(getByLabelText(REPEAT_OFF_LABEL)).toBeTruthy()
      expect(getByLabelText(ADD_TO_FAVORITES_LABEL)).toBeTruthy()
      expect(getByLabelText(PREV_LABEL)).toBeTruthy()
      expect(getByLabelText(PLAY_LABEL)).toBeTruthy()
      expect(getByLabelText(NEXT_LABEL)).toBeTruthy()
      expect(getByTestId(TRANSPORT_CLUSTER_TEST_ID)).not.toHaveStyle({ marginLeft: 'auto' })
    })
  })
})
