import { createCtx } from '@reatom/framework'
import { act, fireEvent, screen, waitFor } from '@testing-library/react-native'
import { useState } from 'react'
import { Platform, StyleSheet } from 'react-native'
import { onboardingTargetRectsAtom, onboardingTourAtom } from 'features/onboarding'
import { currentPlaylistAtom, isPlayerExpandedAtom } from 'entities/player'
import { myPlaylistsAtom } from 'entities/playlist'
import { type AudioPlayerData } from 'entities/sermon'
import { createListFocusModel } from 'shared/lib/list-navigation'
import { mockMeasureInWindow, spyOnMeasureInWindow } from 'shared/mocks/measure'
import { renderWithProviders } from 'shared/mocks/renderWithProviders'
import { COLORS, PLAYER_CHIP, PLAYER_ICON_ALPHA, withAlpha } from 'shared/ui/theme'
import { inlineListFocusAtom } from '../../model/inlineListFocusAtom'
import { type createStyles } from '../ExpandablePlayer/styles'
import { expandedControlsStyles } from './expandedControlsStyles'
import { PlayerMenuAnchor } from './PlayerMenuAnchor'

jest.mock('react-native/Libraries/Components/TV/useTVEventHandler', () => ({
  __esModule: true,
  default: jest.fn(),
}))

interface TVRemoteEventLike {
  eventKeyAction?: number
  eventType: string
}

const fireTVMenuKey = async () => {
  const handlers = new Set(
    (
      jest.requireMock('react-native/Libraries/Components/TV/useTVEventHandler') as {
        default: jest.Mock<void, [(event: TVRemoteEventLike) => void]>
      }
    ).default.mock.calls.map(call => call[0]),
  )

  if (handlers.size === 0) throw new Error('useTVEventHandler was not called')

  await act(async () => {
    for (const handler of handlers) handler({ eventKeyAction: 1, eventType: 'menu' })
  })
}

jest.mock('expo-router', () => ({
  useNavigation: () => ({ addListener: jest.fn() }),
}))

const mockEntypoSpy = jest.fn()

jest.mock('@expo/vector-icons', () => {
  const Actual = jest.requireActual('@expo/vector-icons')
  return {
    ...Actual,
    Entypo: (props: Record<string, unknown>) => {
      mockEntypoSpy(props)
      return <Actual.Entypo {...props} />
    },
  }
})

const mockTogglePlaylistSermon = jest.fn()
const mockToggleFavorite = jest.fn()
const mockOnAddToPlaylist = jest.fn()
const mockPlayNewSermon = jest.fn()
const mockResetPlaybackAction = jest.fn()
const mockFlushHistoryProgress = jest.fn()
const mockPlayerMenuProps = jest.fn()
let mockContextMenuAnchorContentInset: number | undefined = undefined

jest.mock('entities/player', () => {
  const { atom } = jest.requireActual('@reatom/framework')
  return {
    currentPlaylistAtom: atom(null, 'testCurrentPlaylistAtom'),
    durationAtom: atom(0, 'testDurationAtom'),
    isPlayerExpandedAtom: atom(false, 'testIsPlayerExpandedAtom'),
    positionAtom: atom(0, 'testPositionAtom'),
    resetPlaybackAction: (...args: unknown[]) => mockResetPlaybackAction(...args),
    usePlayNewSermon: () => mockPlayNewSermon,
  }
})

const SERMON_MENU_ACTION_TEXT = 'Пометить прослушанной'
const mockBuildHistoryMenuActions = jest.fn((_params: unknown) => [
  { onPress: jest.fn(), text: SERMON_MENU_ACTION_TEXT },
])

jest.mock('entities/listening-history', () => ({
  buildHistoryMenuActions: (params: unknown) => mockBuildHistoryMenuActions(params),
  flushHistoryProgressAction: (...args: unknown[]) => mockFlushHistoryProgress(...args),
  useHistoryProgressMap: () => new Map<string, number>(),
  useHistorySermonIds: () => new Set<string>(),
}))

jest.mock('entities/track-list', () => {
  const { Text: RNText } = jest.requireActual('react-native')

  return {
    TracksListItemContextMenu: ({
      anchorContentInset,
      isMenuOpen,
      menuActions,
    }: {
      anchorContentInset?: number
      isMenuOpen: boolean
      menuActions?: Array<{ text: string }>
    }) => {
      mockContextMenuAnchorContentInset = anchorContentInset

      return isMenuOpen ? (
        <>
          {menuActions?.map(action => (
            <RNText key={action.text}>{action.text}</RNText>
          ))}
        </>
      ) : null
    },
  }
})

jest.mock('entities/playlist', () => {
  const { atom } = jest.requireActual('@reatom/framework')
  return {
    myPlaylistsAtom: atom([], 'testMyPlaylistsAtom'),
    togglePlaylistSermon: (...args: unknown[]) => mockTogglePlaylistSermon(...args),
    useFavoriteSermon: () => ({ isFavorite: false, toggleFavorite: mockToggleFavorite }),
  }
})

jest.mock('../PlayerMenu/PlayerMenu', () => {
  const { Pressable: RNPressable, Text: RNText } = jest.requireActual('react-native')
  return {
    PlayerMenu: (props: {
      canRemoveFromPlaylist: boolean
      onClose: () => void
      onRequestRemoveFromPlaylist?: () => void
      onShare: () => void
      visible?: boolean
    }) => {
      mockPlayerMenuProps(props)
      if (props.visible === false) return null

      return (
        <>
          {props.canRemoveFromPlaylist && props.onRequestRemoveFromPlaylist ? (
            <RNPressable
              onPress={() => {
                props.onRequestRemoveFromPlaylist?.()
                props.onClose()
              }}
            >
              <RNText>Удалить из текущего плейлиста</RNText>
            </RNPressable>
          ) : null}
          <RNPressable
            onPress={() => {
              props.onShare()
              props.onClose()
            }}
          >
            <RNText>Поделиться проповедью</RNText>
          </RNPressable>
        </>
      )
    },
  }
})

// Forces the pressed state on every IconButton so the trigger's pressed visual
// is observable: react-native-tvos holds no pressed frame between presses.
jest.mock('shared/ui/icon-button', () => {
  const { createElement, forwardRef } = jest.requireActual('react')
  const actual = jest.requireActual('shared/ui/icon-button')
  const ForcedPressedIconButton = forwardRef((props: Record<string, unknown>, ref: unknown) =>
    // eslint-disable-next-line camelcase -- React Native's public Pressable prop is snake_case
    createElement(actual.IconButton, { ...props, ref, testOnly_pressed: true }),
  )

  return { ...actual, IconButton: ForcedPressedIconButton }
})

jest.mock('react-native-qrcode-svg', () => {
  const { View } = jest.requireActual('react-native')
  return { __esModule: true, default: () => <View /> }
})

const MENU_BUTTON_LABEL = 'Меню плеера'
const SHARE_MENU_TEXT = 'Поделиться проповедью'
const COPY_TEXT = 'Копировать ссылку'
const MODAL_BACKDROP_TEST_ID = 'modal-backdrop'
const REMOVE_MENU_TEXT = 'Удалить из текущего плейлиста'
const REMOVE_DIALOG_TITLE = 'Удалить из плейлиста?'
const REMOVE_DIALOG_MESSAGE =
  'Проповедь будет удалена из текущего плейлиста. Выберите, где продолжить прослушивание.'
const CHOOSER_TITLE = 'Где продолжить прослушивание?'
const SKIP_TEXT = 'Закрыть плеер'
const CONFIRM_TEXT = 'Удалить'
const CANCEL_TEXT = 'Отмена'
const PLAYLIST_ID = 'custom-abcdef0123456789'
const CANDIDATE_ID = 'candidate-playlist'
const CANDIDATE_TITLE = 'Другой плейлист'
const TARGET_ID = 'player-fullscreen.menu'
const RECT = { height: 4, width: 3, x: 1, y: 2 }
const CONTROL_CHIP_FILL = withAlpha(PLAYER_CHIP.white, PLAYER_CHIP.activeAlpha)

const paintedChips = () =>
  screen.root?.queryAll(
    node => StyleSheet.flatten(node.props.style)?.backgroundColor === CONTROL_CHIP_FILL,
  ) ?? []

const MOCK_AUDIO: AudioPlayerData = {
  artist: 'Author',
  artwork: null,
  audioUrl: 'https://example.com/audio.mp3',
  id: 'sermon-1',
  title: 'Sermon',
}

const PLAYLIST = {
  artwork: null,
  id: PLAYLIST_ID,
  sermons: [MOCK_AUDIO],
  title: 'Плейлист',
}

const STYLES = {
  menuButton: {},
  menuContainer: {},
  menuIcon: {},
} as unknown as ReturnType<typeof createStyles>

const Harness = () => {
  const [showMenu, setShowMenu] = useState(false)

  return (
    <PlayerMenuAnchor
      styles={STYLES}
      audio={MOCK_AUDIO}
      visualState='cloud'
      showMenu={showMenu}
      setShowMenu={setShowMenu}
      onShowDetails={jest.fn()}
      onToggleCache={jest.fn()}
      onOpenSoundSettings={jest.fn()}
      onAddToPlaylist={mockOnAddToPlaylist}
    />
  )
}

const renderAnchor = async ({
  isLocal = true,
  withCandidate = false,
}: { isLocal?: boolean; withCandidate?: boolean } = {}) => {
  mockMeasureInWindow(RECT)
  const ctx = createCtx()
  currentPlaylistAtom(ctx, PLAYLIST)
  const localPlaylists = isLocal
    ? [{ id: PLAYLIST_ID, sermonIds: [], sermons: [], title: 'П' }]
    : []
  const candidates = withCandidate
    ? [
        {
          id: CANDIDATE_ID,
          sermonIds: [MOCK_AUDIO.id],
          sermons: [MOCK_AUDIO],
          title: CANDIDATE_TITLE,
        },
      ]
    : []
  myPlaylistsAtom(ctx, [...localPlaylists, ...candidates])
  const utils = await renderWithProviders(<Harness />, { ctx })
  await act(async () => {
    fireEvent.press(utils.getByLabelText(MENU_BUTTON_LABEL))
  })
  return { ...utils, ctx }
}

describe('<PlayerMenuAnchor>', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  test('drives the sheet PlayerMenu through the visible prop and measured anchor', async () => {
    const { getByText, queryByText } = await renderAnchor()

    expect(mockPlayerMenuProps).toHaveBeenLastCalledWith(
      expect.objectContaining({ anchor: RECT, visible: true }),
    )

    await act(async () => {
      fireEvent.press(getByText(REMOVE_MENU_TEXT))
    })

    expect(mockPlayerMenuProps).toHaveBeenLastCalledWith(
      expect.objectContaining({ visible: false }),
    )
    expect(queryByText(REMOVE_MENU_TEXT)).toBeNull()
  })

  test('opens the menu only after the trigger anchor is measured', async () => {
    const callbacks: Array<(x: number, y: number, width: number, height: number) => void> = []
    spyOnMeasureInWindow().mockImplementation(callback => {
      callbacks.push(callback)
    })
    const ctx = createCtx()
    currentPlaylistAtom(ctx, PLAYLIST)
    myPlaylistsAtom(ctx, [{ id: PLAYLIST_ID, sermonIds: [], sermons: [], title: 'П' }])
    const utils = await renderWithProviders(<Harness />, { ctx })

    await act(async () => {
      fireEvent.press(utils.getByLabelText(MENU_BUTTON_LABEL))
    })

    // The measured anchor must exist before the sheet opens, otherwise the
    // surface paints at its natural size for a frame instead of the button circle.
    expect(mockPlayerMenuProps).toHaveBeenLastCalledWith(
      expect.objectContaining({ visible: false }),
    )

    await act(async () => {
      callbacks.at(-1)?.(RECT.x, RECT.y, RECT.width, RECT.height)
    })

    expect(mockPlayerMenuProps).toHaveBeenLastCalledWith(
      expect.objectContaining({ anchor: RECT, visible: true }),
    )
  })

  test('threads the trigger dots glyph inset into the sheet menu and context menu', async () => {
    await renderAnchor()

    // 21px Entypo dots in the 48px touch target + 20/512 em right bearing.
    expect(mockPlayerMenuProps).toHaveBeenLastCalledWith(
      expect.objectContaining({ anchorContentInset: 14.3203125 }),
    )
    expect(mockContextMenuAnchorContentInset).toBeCloseTo(14.3203125, 6)
  })

  test('hides the remove item when the current playlist is not local', async () => {
    const { queryByText } = await renderAnchor({ isLocal: false })

    expect(queryByText(REMOVE_MENU_TEXT)).toBeNull()
  })

  test('wires the grid tiles with the favorite toggle and add-to-playlist for the current sermon', async () => {
    await renderAnchor()

    expect(mockPlayerMenuProps).toHaveBeenLastCalledWith(
      expect.objectContaining({
        isFavorite: false,
        onAddToPlaylist: expect.any(Function),
        onToggleFavorite: expect.any(Function),
      }),
    )

    const menuProps = mockPlayerMenuProps.mock.calls.at(-1)?.[0] as {
      onAddToPlaylist: () => void
      onToggleFavorite: () => void
    }
    menuProps.onAddToPlaylist()
    menuProps.onToggleFavorite()

    expect(mockOnAddToPlaylist).toHaveBeenCalledWith(MOCK_AUDIO)
    expect(mockToggleFavorite).toHaveBeenCalledTimes(1)
  })

  test('share item opens the share modal and the backdrop closes it', async () => {
    const { getByTestId, getByText, queryByText } = await renderAnchor()

    await act(async () => {
      fireEvent.press(getByText(SHARE_MENU_TEXT))
    })
    await waitFor(() => expect(getByText(COPY_TEXT)).toBeTruthy())

    expect(queryByText(REMOVE_MENU_TEXT)).toBeNull()
    expect(getByText(SHARE_MENU_TEXT)).toBeTruthy()

    await act(async () => {
      fireEvent.press(getByTestId(MODAL_BACKDROP_TEST_ID))
    })

    expect(queryByText(COPY_TEXT)).toBeNull()
  })

  test('item press opens the confirmation and closes the menu', async () => {
    const { getByText, queryByText } = await renderAnchor()

    await act(async () => {
      fireEvent.press(getByText(REMOVE_MENU_TEXT))
    })
    await waitFor(() => expect(getByText(REMOVE_DIALOG_TITLE)).toBeTruthy())

    expect(getByText(REMOVE_DIALOG_MESSAGE)).toBeTruthy()
    expect(queryByText(REMOVE_MENU_TEXT)).toBeNull()
    expect(mockTogglePlaylistSermon).not.toHaveBeenCalled()
  })

  test('confirm removes the sermon', async () => {
    const { ctx, getByText } = await renderAnchor()

    await act(async () => {
      fireEvent.press(getByText(REMOVE_MENU_TEXT))
    })
    await waitFor(() => expect(getByText(CONFIRM_TEXT)).toBeTruthy())
    await act(async () => {
      fireEvent.press(getByText(CONFIRM_TEXT))
    })

    expect(mockTogglePlaylistSermon).toHaveBeenCalledWith(ctx, PLAYLIST_ID, MOCK_AUDIO, false, {
      suppressPlayerReset: true,
    })
    // No other playlist holds the sermon — the player closes with no chooser.
    expect(mockResetPlaybackAction).toHaveBeenCalledWith(ctx)
  })

  test('offers the candidate playlists when the sermon lives elsewhere', async () => {
    const { getByText } = await renderAnchor({ withCandidate: true })

    await act(async () => {
      fireEvent.press(getByText(REMOVE_MENU_TEXT))
    })
    await waitFor(() => expect(getByText(CONFIRM_TEXT)).toBeTruthy())
    await act(async () => {
      fireEvent.press(getByText(CONFIRM_TEXT))
    })

    expect(getByText(CHOOSER_TITLE)).toBeTruthy()
    expect(getByText(CANDIDATE_TITLE)).toBeTruthy()
    expect(mockResetPlaybackAction).not.toHaveBeenCalled()
  })

  test('picking a playlist continues playback there without closing the player', async () => {
    const { getByText, queryByText } = await renderAnchor({ withCandidate: true })

    await act(async () => {
      fireEvent.press(getByText(REMOVE_MENU_TEXT))
    })
    await waitFor(() => expect(getByText(CONFIRM_TEXT)).toBeTruthy())
    await act(async () => {
      fireEvent.press(getByText(CONFIRM_TEXT))
    })
    await act(async () => {
      fireEvent.press(getByText(CANDIDATE_TITLE))
    })

    expect(mockPlayNewSermon).toHaveBeenCalledWith({
      playlist: expect.objectContaining({ id: CANDIDATE_ID }),
      sermon: expect.objectContaining({ id: MOCK_AUDIO.id }),
    })
    expect(mockResetPlaybackAction).not.toHaveBeenCalled()
    await waitFor(() => expect(queryByText(CHOOSER_TITLE)).toBeNull())
  })

  test('closing the chooser falls back to closing the player', async () => {
    const { ctx, getByText, queryByText } = await renderAnchor({ withCandidate: true })

    await act(async () => {
      fireEvent.press(getByText(REMOVE_MENU_TEXT))
    })
    await waitFor(() => expect(getByText(CONFIRM_TEXT)).toBeTruthy())
    await act(async () => {
      fireEvent.press(getByText(CONFIRM_TEXT))
    })
    await act(async () => {
      fireEvent.press(getByText(SKIP_TEXT))
    })

    expect(mockResetPlaybackAction).toHaveBeenCalledWith(ctx)
    await waitFor(() => expect(queryByText(CHOOSER_TITLE)).toBeNull())
  })

  test('cancel does not remove the sermon', async () => {
    const { getByText } = await renderAnchor()

    await act(async () => {
      fireEvent.press(getByText(REMOVE_MENU_TEXT))
    })
    await waitFor(() => expect(getByText(CANCEL_TEXT)).toBeTruthy())
    await act(async () => {
      fireEvent.press(getByText(CANCEL_TEXT))
    })

    expect(mockTogglePlaylistSermon).not.toHaveBeenCalled()
  })

  test('registers its spotlight rect for the player menu target', async () => {
    mockMeasureInWindow(RECT)
    const ctx = createCtx()
    onboardingTourAtom(ctx, { deckIndex: 4, scenarioId: 'player-intro', skippedDeckIndexes: [] })

    await renderWithProviders(
      <PlayerMenuAnchor
        styles={STYLES}
        showMenu={false}
        audio={MOCK_AUDIO}
        visualState='cloud'
        setShowMenu={jest.fn()}
        onShowDetails={jest.fn()}
        onToggleCache={jest.fn()}
        onboardingTargetId={TARGET_ID}
        onOpenSoundSettings={jest.fn()}
      />,
      { ctx },
    )

    await waitFor(() =>
      expect(Object.values(ctx.get(onboardingTargetRectsAtom)[TARGET_ID] ?? {})).toEqual([RECT]),
    )
  })
})

describe('<PlayerMenuAnchor> menu icon', () => {
  test('uses the horizontal three-dot glyph', async () => {
    mockEntypoSpy.mockClear()

    await renderWithProviders(<Harness />)

    expect(mockEntypoSpy).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'dots-three-horizontal' }),
    )
  })

  test('tints the trigger like the neighboring fullscreen controls', () => {
    const menuIcon = StyleSheet.flatten(expandedControlsStyles.menuIcon)
    const controlIcon = StyleSheet.flatten(expandedControlsStyles.controlIcon)

    expect(menuIcon?.color).toBe(controlIcon?.color)
    expect(menuIcon?.color).toBe(withAlpha(COLORS.white, PLAYER_ICON_ALPHA))
  })
})

describe('<PlayerMenuAnchor> press visual', () => {
  test('the trigger paints no pressed opacity while pressed', async () => {
    mockMeasureInWindow(RECT)

    await renderWithProviders(<Harness />)

    expect(screen.getByLabelText(MENU_BUTTON_LABEL)).not.toHaveStyle({ opacity: 0.6 })
  })
})

describe('<PlayerMenuAnchor> trigger backdrop', () => {
  test('keeps the trigger on a transparent backdrop in both states (no white circle)', async () => {
    mockMeasureInWindow(RECT)
    await renderWithProviders(<Harness />)

    const trigger = screen.getByLabelText(MENU_BUTTON_LABEL)
    expect(paintedChips()).toHaveLength(0)
    expect(StyleSheet.flatten(trigger.props.style)).toMatchObject({
      backgroundColor: 'transparent',
    })

    await act(async () => {
      fireEvent.press(trigger)
    })

    // The menu bubble is the only glass surface: the button never paints its
    // own white circle while the menu opens, it dissolves under the bubble.
    expect(paintedChips()).toHaveLength(0)
    expect(StyleSheet.flatten(trigger.props.style)).toMatchObject({
      backgroundColor: 'transparent',
    })
  })
})

const renderMenuKeyAnchor = async ({
  isExpanded,
  rowIndex,
}: {
  isExpanded: boolean
  rowIndex?: number
}) => {
  const ctx = createCtx()
  currentPlaylistAtom(ctx, PLAYLIST)
  isPlayerExpandedAtom(ctx, isExpanded)
  if (rowIndex === undefined) inlineListFocusAtom(ctx, null)
  else {
    const model = createListFocusModel(4)
    model.enter(ctx, rowIndex)
    inlineListFocusAtom(ctx, model)
  }
  await renderWithProviders(<Harness />, { ctx })

  return ctx
}

describe('<PlayerMenuAnchor> remote MENU key', () => {
  let restorePlatform: ReturnType<typeof jest.replaceProperty>

  beforeEach(() => {
    jest.clearAllMocks()
    mockMeasureInWindow(RECT)
    restorePlatform = jest.replaceProperty(Platform, 'OS', 'android')
  })

  afterEach(() => {
    restorePlatform.restore()
  })

  test('opens the playing sermon context menu while expanded with no highlighted queue row', async () => {
    await renderMenuKeyAnchor({ isExpanded: true })

    expect(screen.queryByText(SERMON_MENU_ACTION_TEXT)).toBeNull()

    await fireTVMenuKey()

    expect(screen.getByText(SERMON_MENU_ACTION_TEXT)).toBeTruthy()
  })

  test('stays inert while the player is collapsed', async () => {
    await renderMenuKeyAnchor({ isExpanded: false })

    await fireTVMenuKey()

    expect(screen.queryByText(SERMON_MENU_ACTION_TEXT)).toBeNull()
  })

  test('yields to a highlighted queue row', async () => {
    await renderMenuKeyAnchor({ isExpanded: true, rowIndex: 0 })

    await fireTVMenuKey()

    expect(screen.queryByText(SERMON_MENU_ACTION_TEXT)).toBeNull()
  })

  test('opens when the queue is entered on a row menu trigger (no row highlighted)', async () => {
    await renderMenuKeyAnchor({ isExpanded: true, rowIndex: 1 })

    await fireTVMenuKey()

    expect(screen.getByText(SERMON_MENU_ACTION_TEXT)).toBeTruthy()
  })
})
