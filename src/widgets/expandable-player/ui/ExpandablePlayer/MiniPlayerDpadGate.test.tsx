import { createCtx, type Ctx } from '@reatom/framework'
import { act, fireEvent, screen } from '@testing-library/react-native'
import { Platform, StyleSheet } from 'react-native'
import { type SharedValue } from 'react-native-reanimated'
import { isKeyboardFocusAtom } from 'shared/lib/focus-visibility/isKeyboardFocus'
import { type DpadFocusTarget } from 'shared/lib/tv'
import { renderWithProviders } from 'shared/mocks/renderWithProviders'
import { FOCUS_RING_TEST_ID } from 'shared/ui/focus-ring/FocusRing'
import { LightTheme } from 'shared/ui/theme'
import { MiniPlayer } from './MiniPlayer'
import { createMiniStyles } from './miniStyles'

interface TVRemoteEventLike {
  eventKeyAction?: number
  eventType: string
}

type TVRemoteHandler = (event: TVRemoteEventLike) => void

const mockIsWideLayout = { value: true }

jest.mock('../../model/expandFlightContext', () => {
  const mutable = (value: number) => ({ value })
  const geometry = {
    barProgress: mutable(0),
    contentWidthShared: mutable(390),
    fontScaleShared: mutable(1),
    forceWide: false,
    fullScreenHeightShared: mutable(800),
    leftInsetShared: mutable(0),
    nonTouch: false,
    rightInsetShared: mutable(0),
    screenWidthShared: mutable(400),
    tabBarHeightShared: mutable(98),
    wideBottomInsetShared: mutable(20),
  }

  return { useExpandFlightGeometry: () => geometry }
})

jest.mock('expo-router', () => ({
  useIsFocused: () => true,
  useNavigation: () => ({ addListener: jest.fn() }),
  usePathname: () => '/listen',
}))

const mockFindNodeHandle = jest.fn<null | number, [unknown]>(() => 42)

jest.mock('react-native/Libraries/ReactNative/RendererProxy', () => ({
  ...jest.requireActual('react-native/Libraries/ReactNative/RendererProxy'),
  findNodeHandle: (node: unknown) => mockFindNodeHandle(node),
}))

jest.mock('shared/ui/layout', () => {
  const actual = jest.requireActual('shared/ui/layout')

  return {
    ...actual,
    useIsWideLayout: () => mockIsWideLayout.value,
    useLayoutBaseWidth: () => 390,
  }
})

jest.mock('react-native/Libraries/Components/TV/useTVEventHandler', () => ({
  __esModule: true,
  default: jest.fn(),
}))

const mockUseTVEventHandler = (
  jest.requireMock('react-native/Libraries/Components/TV/useTVEventHandler') as {
    default: jest.Mock<void, [TVRemoteHandler]>
  }
).default

jest.mock('@expo/vector-icons', () => {
  const { Text } = jest.requireActual('react-native')
  const createIcon = (name: string) => (props: { name: string }) => (
    <Text>{`${name}:${props.name}`}</Text>
  )

  return {
    Entypo: createIcon('Entypo'),
    Ionicons: createIcon('Ionicons'),
    MaterialCommunityIcons: createIcon('MaterialCommunityIcons'),
  }
})

jest.mock('shared/model/info-dialog', () => ({ showInfo: jest.fn() }))

jest.mock('entities/playlist', () => ({
  useFavoriteSermon: () => ({ isFavorite: false, toggleFavorite: jest.fn() }),
}))

jest.mock('entities/player', () => {
  const { action, atom } = jest.requireActual('@reatom/framework')
  const { Text } = jest.requireActual('react-native')
  const { IconButton } = jest.requireActual('shared/ui/icon-button')
  const { PlayerControlButton } = jest.requireActual(
    'entities/player/ui/control-button/control-button',
  )
  const { PlayerControlButtonType } = jest.requireActual(
    'entities/player/ui/control-button/control-button.types',
  )
  const { BufferingIndicator } = jest.requireActual(
    'entities/player/ui/control-button/BufferingIndicator',
  )
  const mockIsPlayerExpandedAtom = atom(false, 'mockIsPlayerExpandedAtom')
  const {
    bufferedProgressStateAtom,
    downloadingAudioUrlAtom,
    downloadProgressAtom,
    isDownloadingAtom,
  } = jest.requireActual('entities/player/lib/download-model')

  return {
    bufferedProgressStateAtom,
    BufferingIndicator,
    closePlayerSheetAction: action(
      (ctx: Ctx) => mockIsPlayerExpandedAtom(ctx, false),
      'mockClosePlayerSheet',
    ),
    downloadingAudioUrlAtom,
    downloadProgressAtom,
    isDownloadingAtom,
    isPlayerExpandedAtom: mockIsPlayerExpandedAtom,
    isSyntheticPlaylist: jest.requireActual('entities/player/lib/isSyntheticPlaylist')
      .isSyntheticPlaylist,
    openPlayerSheetAction: action(async (ctx: Ctx) => {
      await Promise.resolve()
      mockIsPlayerExpandedAtom(ctx, true)
    }, 'mockOpenPlayerSheet'),
    PlayerControlButton,
    PlayerControlButtonType,
    PlayerControlsSize: { Small: 20 },
    PlayerRepeatToggle: ({ dpadFocus }: { dpadFocus?: DpadFocusTarget }) => {
      const { ref, ...focusProps } = dpadFocus ?? {}

      return (
        <IconButton
          ref={ref}
          {...focusProps}
          Icon={<Text>repeat</Text>}
          accessibilityLabel='Повтор: выключен'
        />
      )
    },
    SermonPlayerControls: ({
      focusSlots,
    }: {
      focusSlots?: { next?: DpadFocusTarget; play?: DpadFocusTarget; prev?: DpadFocusTarget }
    }) => (
      <>
        <PlayerControlButton dpadFocus={focusSlots?.prev} type={PlayerControlButtonType.Prev} />
        <PlayerControlButton dpadFocus={focusSlots?.play} type={PlayerControlButtonType.Play} />
        <PlayerControlButton dpadFocus={focusSlots?.next} type={PlayerControlButtonType.Next} />
      </>
    ),
  }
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
    snapshotMembership: jest.fn(),
  }),
}))

jest.mock('../PlayerMenu/PlayerMenu', () => ({ PlayerMenu: () => null }))

jest.mock('shared/ui/menu', () => ({ AnchoredDropdown: () => null }))

const AUDIO = {
  artist: 'Автор',
  artwork: 'https://example.com/artwork.jpg',
  audioUrl: 'https://example.com/audio.mp3',
  id: 'sermon-1',
  title: 'Проповедь',
}

const REPEAT_LABEL = 'Повтор: выключен'
const PREV_LABEL = 'Предыдущая проповедь'
const PLAY_LABEL = 'Воспроизвести'
const NEXT_LABEL = 'Следующая проповедь'
const FAVORITE_LABEL = 'Добавить в избранное'
const MENU_LABEL = 'Меню плеера'
const TEXT_SERMON_LABEL = 'Текст проповеди'
const PLAYLIST_LABEL = 'Открыть плейлист'
const EXPAND_LABEL = 'Развернуть плеер'
const TV_WIDE_CONTROLS = [
  REPEAT_LABEL,
  PREV_LABEL,
  PLAY_LABEL,
  NEXT_LABEL,
  FAVORITE_LABEL,
  MENU_LABEL,
  TEXT_SERMON_LABEL,
  PLAYLIST_LABEL,
  EXPAND_LABEL,
]
const WIDE_CONTROLS = [
  REPEAT_LABEL,
  PREV_LABEL,
  PLAY_LABEL,
  NEXT_LABEL,
  FAVORITE_LABEL,
  MENU_LABEL,
  TEXT_SERMON_LABEL,
  PLAYLIST_LABEL,
]
const TITLE_NAME_PATTERN = new RegExp(AUDIO.title)
const ACTION_DOWN = 0
const ACTION_UP = 1

const fireTVEvent = async (event: TVRemoteEventLike) => {
  const handler = mockUseTVEventHandler.mock.calls.at(-1)?.[0]

  if (!handler) throw new Error('useTVEventHandler was not called')

  await act(async () => {
    handler(event)
  })
}

const renderPill = (ctx: Ctx = createCtx(), isCovered = false) =>
  renderWithProviders(
    <MiniPlayer
      isLight
      audio={AUDIO}
      playing={false}
      playlist={null}
      miniBarStyle={{}}
      onPress={jest.fn()}
      showSpinner={false}
      barCollapsed={false}
      isCovered={isCovered}
      miniPan={{} as never}
      miniBarRestingStyle={{}}
      currentTheme={LightTheme}
      miniStyles={createMiniStyles(LightTheme)}
      onPlayPause={jest.fn().mockResolvedValue(undefined)}
      progress={{ value: 0 } as unknown as SharedValue<number>}
    />,
    { ctx },
  )

const getHost = () => screen.getByRole('button', { name: TITLE_NAME_PATTERN })

const getControl = (label: string) => screen.getByRole('button', { name: label })

let mockNow = 1000
const LONG_KEY_HOLD_MS = 1000

const pressDownKey = async () => {
  await fireTVEvent({ eventKeyAction: ACTION_UP, eventType: 'down' })
}

const enterPill = async () => {
  await act(async () => {
    fireEvent(getHost(), 'focus')
  })
  // The Down that moved focus onto the host releases its key-up: consumed.
  await pressDownKey()
  await pressDownKey()
}

describe('<MiniPlayer> D-pad gate', () => {
  beforeEach(() => {
    jest.replaceProperty(Platform, 'OS', 'android')
    mockIsWideLayout.value = true
    mockNow = 1000
    jest.spyOn(Date, 'now').mockImplementation(() => mockNow)
    jest.clearAllMocks()
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  test('keeps the wide pill host as the only focus target before entry', async () => {
    await renderPill()

    expect(getHost().props.focusable).toBe(true)

    for (const label of WIDE_CONTROLS) expect(getControl(label).props.focusable).toBe(false)
  })

  test('covered pill leaves the focus chain: host and controls are non-focusable', async () => {
    await renderPill(createCtx(), true)

    expect(getHost().props.focusable).toBe(false)
    for (const label of WIDE_CONTROLS) expect(getControl(label).props.focusable).toBe(false)
  })

  test('Down enters the player and focuses the first wide control', async () => {
    await renderPill()
    await enterPill()

    expect(getHost().props.focusable).toBe(true)
    for (const label of WIDE_CONTROLS) expect(getControl(label).props.focusable).toBe(true)

    expect(getControl(REPEAT_LABEL).props.hasTVPreferredFocus).toBe(true)
    expect(getControl(PLAY_LABEL).props.hasTVPreferredFocus).toBe(false)
  })

  test('a focused control drops the pending entry request', async () => {
    await renderPill()
    await enterPill()

    await act(async () => {
      fireEvent(getControl(PLAY_LABEL), 'focus')
    })

    expect(getControl(REPEAT_LABEL).props.hasTVPreferredFocus).toBe(false)
  })

  test('routes child Up to the pill host so exiting lands in one hop', async () => {
    await renderPill()
    await enterPill()

    expect(getControl(REPEAT_LABEL).props.nextFocusUp).toBe(42)
  })

  test('Up exits back to the pill host and disables the child controls', async () => {
    await renderPill()
    await enterPill()

    await fireTVEvent({ eventKeyAction: ACTION_UP, eventType: 'up' })

    expect(getHost().props.focusable).toBe(true)
    for (const label of WIDE_CONTROLS) expect(getControl(label).props.focusable).toBe(false)
  })

  test('ignores Down while the pill host is not focused', async () => {
    await renderPill()

    await fireTVEvent({ eventKeyAction: ACTION_UP, eventType: 'down' })
    await fireTVEvent({ eventKeyAction: ACTION_DOWN, eventType: 'down' })

    expect(getControl(REPEAT_LABEL).props.focusable).toBe(false)
  })

  test('stays on the host when the Down that lands focus on the pill is released', async () => {
    await renderPill()
    await act(async () => {
      fireEvent(getHost(), 'focus')
    })

    // The same Down tap that moved focus onto the host releases its key-up
    // right after landing: it must leave the host highlighted, not dive in.
    // The release may be arbitrarily late (a held key), so the decision cannot
    // depend on the time elapsed since focus arrived.
    mockNow += LONG_KEY_HOLD_MS
    await fireTVEvent({ eventKeyAction: ACTION_UP, eventType: 'down' })

    expect(getControl(REPEAT_LABEL).props.focusable).toBe(false)
    expect(getHost().props.focusable).toBe(true)

    await pressDownKey()
    expect(getControl(REPEAT_LABEL).props.focusable).toBe(true)
  })

  test('stays on the host when the landing key is a longDown release', async () => {
    await renderPill()
    await act(async () => {
      fireEvent(getHost(), 'focus')
    })

    mockNow += LONG_KEY_HOLD_MS
    await fireTVEvent({ eventKeyAction: ACTION_UP, eventType: 'longDown' })

    expect(getControl(REPEAT_LABEL).props.focusable).toBe(false)

    await pressDownKey()
    expect(getControl(REPEAT_LABEL).props.focusable).toBe(true)
  })

  test('a Down after exiting back to the host enters immediately', async () => {
    await renderPill()
    await enterPill()

    // Native Up key-down lands focus on the host while still entered.
    await act(async () => {
      fireEvent(getHost(), 'focus')
    })
    await fireTVEvent({ eventKeyAction: ACTION_UP, eventType: 'up' })
    expect(getControl(REPEAT_LABEL).props.focusable).toBe(false)

    await pressDownKey()
    expect(getControl(REPEAT_LABEL).props.focusable).toBe(true)
  })

  test('OK enters the controls from the focused host immediately', async () => {
    await renderPill()
    await act(async () => {
      fireEvent(getHost(), 'focus')
    })

    await fireTVEvent({ eventKeyAction: ACTION_UP, eventType: 'select' })

    expect(getControl(REPEAT_LABEL).props.focusable).toBe(true)
  })

  test('the compact pill has a single roving stop on play/pause', async () => {
    mockIsWideLayout.value = false
    await renderPill()
    await enterPill()

    expect(getHost().props.focusable).toBe(true)
    expect(getControl(PLAY_LABEL).props.focusable).toBe(true)
    expect(getControl(PLAY_LABEL).props.hasTVPreferredFocus).toBe(true)
  })

  test('shows the host focus ring when native focus lands on the mini pill', async () => {
    const ctx = createCtx()
    isKeyboardFocusAtom(ctx, true)
    await renderPill(ctx)

    await act(async () => {
      fireEvent(getHost(), 'focus')
    })

    const ring = screen.getByTestId(FOCUS_RING_TEST_ID)
    expect(ring).toBeTruthy()
    // The ring sits flush with the host bounds, so the rounded pill keeps it
    // fully visible inside its frame.
    expect(StyleSheet.flatten(ring.props.style)).toMatchObject({
      bottom: 0,
      left: 0,
      right: 0,
      top: 0,
    })
  })

  test('does not enter the pill when focus leaves the host before the Down key-up', async () => {
    await renderPill()
    await act(async () => {
      fireEvent(getHost(), 'focus')
    })
    // The landing release is consumed once; the host still holds focus.
    await pressDownKey()
    expect(getControl(REPEAT_LABEL).props.focusable).toBe(false)

    // Native focus moves away (blur) and the key-up arrives before React has
    // committed the blur render: the handler must read synchronous focus state,
    // never a stale isContainerFocused closure, or it enters the pill and steals
    // native focus back from the page.
    const handler = mockUseTVEventHandler.mock.calls.at(-1)?.[0]
    if (!handler) throw new Error('useTVEventHandler was not called')
    await act(async () => {
      fireEvent(getHost(), 'blur')
      handler({ eventKeyAction: ACTION_UP, eventType: 'down' })
    })

    expect(getControl(REPEAT_LABEL).props.focusable).toBe(false)
  })
})

describe('<MiniPlayer> D-pad gate on TV', () => {
  let isTvSpy: jest.SpyInstance

  beforeEach(() => {
    jest.replaceProperty(Platform, 'OS', 'android')
    isTvSpy = jest.spyOn(Platform, 'isTV', 'get').mockReturnValue(true)
    mockIsWideLayout.value = true
    jest.spyOn(Date, 'now').mockImplementation(() => 1000)
    jest.clearAllMocks()
  })

  afterEach(() => {
    isTvSpy.mockRestore()
    jest.restoreAllMocks()
  })

  test('leaves the island unfocusable on TV and makes every pill button a direct roving target', async () => {
    await renderPill()

    expect(getHost().props.focusable).toBe(false)
    for (const label of TV_WIDE_CONTROLS) expect(getControl(label).props.focusable).toBe(true)

    expect(getControl(EXPAND_LABEL).props.nextFocusLeft).toBe(42)
    expect(getControl(EXPAND_LABEL).props.nextFocusRight).toBe(42)
    expect(getControl(EXPAND_LABEL).props.nextFocusUp).toBeUndefined()
    expect(getControl(PLAYLIST_LABEL).props.nextFocusRight).toBe(42)
  })

  test('wires both compact pill buttons on TV (play then expand)', async () => {
    mockIsWideLayout.value = false
    await renderPill()

    expect(getHost().props.focusable).toBe(false)
    expect(getControl(PLAY_LABEL).props.focusable).toBe(true)
    expect(getControl(EXPAND_LABEL).props.focusable).toBe(true)
  })

  test('covered pill buttons are non-focusable on TV too', async () => {
    await renderPill(createCtx(), true)

    expect(getHost().props.focusable).toBe(false)
    for (const label of TV_WIDE_CONTROLS) expect(getControl(label).props.focusable).toBe(false)
  })
})
