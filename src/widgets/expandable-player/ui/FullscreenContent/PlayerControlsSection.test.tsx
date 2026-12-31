import { fireEvent, screen, within } from '@testing-library/react-native'
import { useEffect } from 'react'
import { Platform, StyleSheet } from 'react-native'
import { makeMutable, type SharedValue } from 'react-native-reanimated'
import { PlayerRepeatToggle } from 'entities/player'
import { type PlaylistData } from 'entities/playlist'
import { type AudioPlayerData } from 'entities/sermon'
import { useFocusTargetRegistration } from 'shared/lib/list-navigation'
import { renderWithProviders } from 'shared/mocks'
import { showInfo } from 'shared/model/info-dialog'
import { PLAYER_TRANSPORT_SLOTS, playerTransportRow } from 'shared/ui/layout'
import {
  COLORS,
  INDENTS,
  LightTheme,
  MIN_TOUCH_TARGET,
  PLAYER_ICON_ALPHA,
  RADIUSES,
  withAlpha,
} from 'shared/ui/theme'
import { getContainerTransformStyle } from '../../lib/getContainerTransformStyle'
import {
  getWideFullscreenColumnWidth,
  getWidePlayerComposition,
  getWideQueuePanelWidth,
  WIDE_FULLSCREEN_COLUMN_WIDTH,
} from '../../lib/wideFullscreenPlayerLayout'
import { type ExpandFlightGeometry, ExpandFlightProvider } from '../../model/expandFlightContext'
import { createStyles } from '../ExpandablePlayer/styles'
import { expandedControlsStyles, PLAYER_ROWS_GAP } from './expandedControlsStyles'
import { type FullscreenControlsFocus } from './fullscreenControlsFocus.types'
import { PlayerControlsSection } from './PlayerControlsSection'
import { playerLateralGutter, wideActionsClusterRight } from './playerLateralGutter'
import { PlayerMenuAnchor } from './PlayerMenuAnchor'

const NO_PLAYLIST_TITLE = 'Плейлист не выбран'
const NO_PLAYLIST_MESSAGE = 'Эта проповедь воспроизводится без плейлиста'
const OPEN_PLAYLIST_LABEL = 'Открыть плейлист'
const BACK_TO_COVER_LABEL = 'Показать обложку'
const HIDE_PLAYLIST_LABEL = 'Скрыть плейлист'
const TRACK_INFO_TITLE_SLOT_TEST_ID = 'track-info-title-slot'
const COVER_PRIMARY = '#445566'
const DARKENED_COVER_PRIMARY = '#33404d'
const PLAYER_ICON_WHITE = withAlpha(COLORS.white, PLAYER_ICON_ALPHA)
// The control chips wrap the 25 glyph with a 5dp pad per side (favorites use
// the smaller 3dp-pad variant).
const ACTIVE_CIRCLE_SIZE = 35
const ACTIVE_CIRCLE_FILL = withAlpha('#ffffff', 0.5)

jest.mock('shared/model/info-dialog', () => ({ showInfo: jest.fn() }))

let mockIsWideLayout = false
let mockWindowWidth = 1440

jest.mock('../../model/usePlayerWindowSize', () => ({
  usePlayerWindowSize: () => ({ fontScale: 1, height: 900, width: mockWindowWidth }),
}))

jest.mock('shared/ui/layout', () => ({
  ...jest.requireActual('shared/ui/layout'),
  useIsWideLayout: () => mockIsWideLayout,
}))

const mockedShowInfo = showInfo as jest.MockedFunction<typeof showInfo>

jest.mock('expo-router', () => ({
  useIsFocused: () => true,
  useNavigation: () => ({ addListener: jest.fn() }),
}))

jest.mock('react-native/Libraries/ReactNative/RendererProxy', () => ({
  ...jest.requireActual('react-native/Libraries/ReactNative/RendererProxy'),
  findNodeHandle: (node: unknown) => (node as { id?: number } | null)?.id ?? null,
}))

jest.mock('shared/ui', () => {
  const actual = jest.requireActual('shared/ui')
  const { Text } = jest.requireActual('react-native')

  return {
    ...actual,
    MovingText: ({ text }: { text: string }) => <Text>{text}</Text>,
    useMarqueeCycle: () => ({}),
  }
})
// PlayerActionsRow pulls the player entity graph (expo-audio) through the repeat
// toggle; this suite only asserts the controls-section layout contract, so the
// repeat toggle is stubbed while the synthetic-playlist predicate stays real.
jest.mock('entities/player', () => ({
  isSyntheticPlaylist: jest.requireActual('entities/player/lib/isSyntheticPlaylist')
    .isSyntheticPlaylist,
  PlayerRepeatToggle: jest.fn(() => null),
}))
jest.mock('./BoundaryHint', () => ({ BoundaryHint: () => null }))
const mockProgressSectionProps = jest.fn()
const mockControlsRowProps = jest.fn()
jest.mock('./PlayerProgressSection', () => ({
  PlayerProgressSection: (props: unknown) => {
    mockProgressSectionProps(props)

    return null
  },
}))
jest.mock('./PlayerControlsRow', () => ({
  PlayerControlsRow: (props: unknown) => {
    mockControlsRowProps(props)

    return null
  },
}))
jest.mock('./PlayerMenuAnchor', () => ({ PlayerMenuAnchor: jest.fn(() => null) }))

const AUDIO: AudioPlayerData = {
  artist: 'Автор',
  artwork: null,
  audioUrl: 'https://example.com/audio.mp3',
  id: 'sermon-1',
  title: 'Тестовая проповедь',
}

const PLAYLIST: PlaylistData = {
  artwork: null,
  cover: { bottomColor: null, primaryColor: COVER_PRIMARY },
  id: 'playlist-1',
  sermons: [],
  title: 'Плейлист',
}

const NO_COVER_PLAYLIST: PlaylistData = {
  ...PLAYLIST,
  cover: null,
}

const SYNTHETIC_PLAYLIST: PlaylistData = {
  artwork: null,
  id: AUDIO.id,
  sermons: [AUDIO],
  title: AUDIO.title,
}

const makeGeometry = (): ExpandFlightGeometry => ({
  barProgress: makeMutable(0),
  contentWidthShared: makeMutable(400),
  fontScaleShared: makeMutable(1),
  forceWide: false,
  fullScreenHeightShared: makeMutable(800),
  leftInsetShared: makeMutable(0),
  nonTouch: false,
  rightInsetShared: makeMutable(0),
  screenWidthShared: makeMutable(400),
  tabBarHeightShared: makeMutable(98),
  topInsetShared: makeMutable(0),
  wideBottomInsetShared: makeMutable(20),
})

const renderSection = (
  insets: { left: number; right: number },
  playlist: PlaylistData = PLAYLIST,
  onOpenPlaylist: () => void = jest.fn(),
  listMode = false,
  showTrackInfo = !listMode,
  focusChain?: FullscreenControlsFocus,
  progress: SharedValue<number> = makeMutable(1),
  isWide = false,
  morphProgress?: SharedValue<number>,
) =>
  renderWithProviders(
    <ExpandFlightProvider value={makeGeometry()}>
      <PlayerControlsSection
        position={0}
        audio={AUDIO}
        duration={1000}
        insets={insets}
        isWide={isWide}
        isCached={false}
        showMenu={false}
        seekTo={jest.fn()}
        listMode={listMode}
        playlist={playlist}
        progress={progress}
        visualState='cloud'
        tapSeek={jest.fn()}
        stopSeek={jest.fn()}
        startSeek={jest.fn()}
        focusChain={focusChain}
        setShowMenu={jest.fn()}
        onShowDetails={jest.fn()}
        onToggleCache={jest.fn()}
        morphProgress={morphProgress}
        showTrackInfo={showTrackInfo}
        onOpenPlaylist={onOpenPlaylist}
        onOpenSoundSettings={jest.fn()}
        styles={createStyles(LightTheme)}
      />
    </ExpandFlightProvider>,
  )

describe('<PlayerControlsSection> strict focus chain', () => {
  test('threads the chain targets into progress and actions rows', async () => {
    const focusChain: FullscreenControlsFocus = {
      addToPlaylist: { nextFocusDown: 2 },
      duration: { nextFocusDown: 4 },
      favorite: { nextFocusDown: 3 },
      getNode: jest.fn(() => null),
      menu: { nextFocusDown: 10 },
      next: { nextFocusDown: 7 },
      play: { nextFocusDown: 6 },
      playlist: { nextFocusDown: 9 },
      prev: { nextFocusDown: 5 },
      progressBar: { nextFocusDown: 4 },
      repeat: { nextFocusDown: 8 },
    }

    await renderSection({ left: 0, right: 0 }, PLAYLIST, jest.fn(), false, true, focusChain)

    expect(mockProgressSectionProps.mock.calls.at(-1)?.[0]).toMatchObject({
      durationFocus: focusChain.duration,
      progressFocus: focusChain.progressBar,
    })
    expect(mockControlsRowProps.mock.calls.at(-1)?.[0]).toEqual(
      expect.objectContaining({ styles: expect.any(Object) }),
    )
    expect(mockControlsRowProps.mock.calls.at(-1)?.[0]).not.toHaveProperty('controlFocus')
    expect(jest.mocked(PlayerRepeatToggle).mock.calls.at(-1)?.[0]).toMatchObject({
      dpadFocus: focusChain.repeat,
    })
    expect(jest.mocked(PlayerMenuAnchor).mock.calls.at(-1)?.[0]).toMatchObject({
      dpadFocus: focusChain.menu,
    })
  })
})

describe('<PlayerControlsSection> list mode sheet chain', () => {
  const SheetListProbe = ({ id }: { id: number }) => {
    const register = useFocusTargetRegistration('sheetList')
    useEffect(() => {
      register({ id } as never)

      return () => register(null)
    }, [register, id])

    return null
  }

  test('routes the progress bar Up back to the sheet list container in list mode', async () => {
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'android')
    const focusChain: FullscreenControlsFocus = {
      addToPlaylist: { nextFocusDown: 2 },
      duration: { nextFocusDown: 4 },
      favorite: { nextFocusDown: 3 },
      getNode: jest.fn(() => null),
      menu: { nextFocusDown: 10 },
      next: { nextFocusDown: 7 },
      play: { nextFocusDown: 6 },
      playlist: { nextFocusDown: 9 },
      prev: { nextFocusDown: 5 },
      progressBar: { nextFocusDown: 4, nextFocusUp: 1 },
      repeat: { nextFocusDown: 8 },
    }

    try {
      await renderWithProviders(
        <>
          <SheetListProbe id={55} />
          <ExpandFlightProvider value={makeGeometry()}>
            <PlayerControlsSection
              listMode
              position={0}
              audio={AUDIO}
              duration={1000}
              isCached={false}
              showMenu={false}
              seekTo={jest.fn()}
              playlist={PLAYLIST}
              visualState='cloud'
              tapSeek={jest.fn()}
              stopSeek={jest.fn()}
              startSeek={jest.fn()}
              focusChain={focusChain}
              setShowMenu={jest.fn()}
              progress={makeMutable(1)}
              onShowDetails={jest.fn()}
              onToggleCache={jest.fn()}
              onOpenPlaylist={jest.fn()}
              insets={{ left: 0, right: 0 }}
              onOpenSoundSettings={jest.fn()}
              styles={createStyles(LightTheme)}
            />
          </ExpandFlightProvider>
        </>,
      )

      expect(mockProgressSectionProps.mock.calls.at(-1)?.[0]).toMatchObject({
        progressFocus: { nextFocusDown: 4, nextFocusUp: 55 },
      })
    } finally {
      restorePlatform.restore()
    }
  })
})

describe('<PlayerControlsSection> horizontal safe-area insets', () => {
  test('offsets the controls container by the shared lateral gutter', async () => {
    const insets = { left: 12, right: 20 }
    const gutter = playerLateralGutter(insets)

    await renderSection(insets)

    const anchoredNode = screen.root?.queryAll(node => {
      const style = StyleSheet.flatten(node.props.style)

      return style?.paddingLeft === gutter.left && style?.paddingRight === gutter.right
    })[0]

    expect(anchoredNode).toBeTruthy()
  })
})

describe('<PlayerControlsSection> row rhythm', () => {
  test('keeps a wide vertical gap between the transport and the actions rows', () => {
    const styles = createStyles(LightTheme)

    expect(PLAYER_ROWS_GAP).toBeGreaterThanOrEqual(16)
    expect(styles.controlsRow.marginBottom).toBe(PLAYER_ROWS_GAP)
  })

  test('builds the transport row from the shared playerTransportRow helper', () => {
    const styles = createStyles(LightTheme)

    expect(StyleSheet.flatten(styles.controlsRow)).toEqual({
      ...playerTransportRow,
      marginBottom: PLAYER_ROWS_GAP,
    })
  })
})

describe('<PlayerControlsSection> playlist button', () => {
  const insets = { left: 0, right: 0 }

  beforeEach(() => {
    jest.clearAllMocks()
  })

  test('explains the missing playlist instead of opening it for the synthetic context', async () => {
    const onOpenPlaylist = jest.fn()
    const { getByRole } = await renderSection(insets, SYNTHETIC_PLAYLIST, onOpenPlaylist)
    const button = getByRole('button', { name: OPEN_PLAYLIST_LABEL })

    expect(button).toBeDisabled()

    fireEvent.press(button)

    expect(mockedShowInfo).toHaveBeenCalledWith(NO_PLAYLIST_MESSAGE, NO_PLAYLIST_TITLE)
    expect(onOpenPlaylist).not.toHaveBeenCalled()
  })

  test('dims the playlist icon for the synthetic context', async () => {
    await renderSection(insets, SYNTHETIC_PLAYLIST)

    const dimmedIcons = screen.root?.queryAll(
      node => StyleSheet.flatten(node.props.style)?.color === COLORS.disabled,
    )

    expect(dimmedIcons).toHaveLength(1)
  })

  test('opens the playlist for a real playlist', async () => {
    const onOpenPlaylist = jest.fn()
    const { getByRole } = await renderSection(insets, PLAYLIST, onOpenPlaylist)

    fireEvent.press(getByRole('button', { name: OPEN_PLAYLIST_LABEL }))

    expect(onOpenPlaylist).toHaveBeenCalledTimes(1)
    expect(mockedShowInfo).not.toHaveBeenCalled()
  })

  test('paints the playlist glyph with the translucent player white', () => {
    const controlIcon = StyleSheet.flatten(expandedControlsStyles.controlIcon)

    expect(controlIcon?.color).toBe(PLAYER_ICON_WHITE)
  })
})

describe('<PlayerControlsSection> list mode', () => {
  const insets = { left: 0, right: 0 }

  beforeEach(() => {
    jest.clearAllMocks()
  })

  test('keeps the song-menu anchor in the actions row outside list mode', async () => {
    await renderSection(insets, PLAYLIST, jest.fn(), false)

    expect(jest.mocked(PlayerMenuAnchor)).toHaveBeenCalledTimes(1)
  })

  test('keeps repeat and the song-menu anchor in the actions row in list mode', async () => {
    await renderSection(insets, PLAYLIST, jest.fn(), true)

    expect(jest.mocked(PlayerMenuAnchor)).toHaveBeenCalledTimes(1)
    expect(jest.mocked(PlayerRepeatToggle)).toHaveBeenCalled()
  })

  test('tints the repeat glyph with the translucent player white', async () => {
    await renderSection(insets, PLAYLIST)

    expect(jest.mocked(PlayerRepeatToggle).mock.calls[0]?.[0]).toMatchObject({
      inactiveColor: PLAYER_ICON_WHITE,
    })
  })

  test('hides the track title slot in list mode (it lives in the compact header)', async () => {
    await renderSection(insets, PLAYLIST, jest.fn(), true)

    expect(screen.queryByTestId(TRACK_INFO_TITLE_SLOT_TEST_ID)).toBeNull()
  })

  test('shows the track title slot outside list mode', async () => {
    await renderSection(insets, PLAYLIST, jest.fn(), false)

    expect(screen.getByTestId(TRACK_INFO_TITLE_SLOT_TEST_ID)).toBeTruthy()
  })

  test('keeps the track title slot while the morph into the queue is in flight', async () => {
    await renderSection(insets, PLAYLIST, jest.fn(), true, true)

    expect(screen.getByTestId(TRACK_INFO_TITLE_SLOT_TEST_ID)).toBeTruthy()
  })

  test('labels the playlist button as back-to-cover in list mode', async () => {
    mockIsWideLayout = false
    const onOpenPlaylist = jest.fn()
    const { getByRole } = await renderSection(insets, PLAYLIST, onOpenPlaylist, true)

    fireEvent.press(getByRole('button', { name: BACK_TO_COVER_LABEL }))

    expect(onOpenPlaylist).toHaveBeenCalledTimes(1)
  })

  test('labels the playlist button as hide-playlist on wide when the queue is open', async () => {
    mockIsWideLayout = true
    try {
      const onOpenPlaylist = jest.fn()
      const { getByRole } = await renderSection(insets, PLAYLIST, onOpenPlaylist, true)

      fireEvent.press(getByRole('button', { name: HIDE_PLAYLIST_LABEL }))

      expect(onOpenPlaylist).toHaveBeenCalledTimes(1)
    } finally {
      mockIsWideLayout = false
    }
  })

  test('paints the list-mode toggle with a compact translucent glass circle', async () => {
    const { getByRole } = await renderSection(insets, PLAYLIST, jest.fn(), true)

    const button = getByRole('button', { name: BACK_TO_COVER_LABEL })
    const buttonStyle = StyleSheet.flatten(button.props.style)
    const chips =
      screen.root?.queryAll(
        node => StyleSheet.flatten(node.props.style)?.width === ACTIVE_CIRCLE_SIZE,
      ) ?? []

    // One visible chip, painted by an inner View; the button keeps the touch box.
    expect(chips).toHaveLength(1)
    expect(StyleSheet.flatten(chips[0].props.style)).toMatchObject({
      backgroundColor: ACTIVE_CIRCLE_FILL,
      borderRadius: RADIUSES.round,
      height: ACTIVE_CIRCLE_SIZE,
      width: ACTIVE_CIRCLE_SIZE,
    })
    expect(buttonStyle.minWidth).toBe(MIN_TOUCH_TARGET)
    expect(buttonStyle.minHeight).toBe(MIN_TOUCH_TARGET)
    expect(buttonStyle.backgroundColor).toBeUndefined()
  })

  test('colors the list-mode icon with the darkened cover primary', async () => {
    await renderSection(insets, PLAYLIST, jest.fn(), true)

    const darkenedNodes = screen.root?.queryAll(
      node => StyleSheet.flatten(node.props.style)?.color === DARKENED_COVER_PRIMARY,
    )

    expect(darkenedNodes).toHaveLength(1)
  })

  test('falls back to the default icon color when the cover palette is missing', async () => {
    await renderSection(insets, NO_COVER_PLAYLIST, jest.fn(), true)

    expect(
      screen.root?.queryAll(
        node => StyleSheet.flatten(node.props.style)?.color === DARKENED_COVER_PRIMARY,
      ),
    ).toHaveLength(0)
    expect(
      screen.root?.queryAll(
        node => StyleSheet.flatten(node.props.style)?.color === PLAYER_ICON_WHITE,
      ),
    ).toHaveLength(1)
  })
})

describe('<PlayerControlsSection> playlist toggle outside list mode', () => {
  const insets = { left: 0, right: 0 }

  test('leaves the toggle unhighlighted in cover mode', async () => {
    const { getByRole } = await renderSection(insets, PLAYLIST, jest.fn(), false)

    const style = StyleSheet.flatten(getByRole('button', { name: OPEN_PLAYLIST_LABEL }).props.style)
    const paintedChips =
      screen.root?.queryAll(
        node => StyleSheet.flatten(node.props.style)?.backgroundColor === ACTIVE_CIRCLE_FILL,
      ) ?? []

    expect(style.backgroundColor).toBeUndefined()
    expect(style.borderRadius).toBeUndefined()
    expect(paintedChips).toHaveLength(0)
  })
})

describe('<PlayerControlsSection> wide controls column', () => {
  const insets = { left: 0, right: 0 }

  beforeEach(() => {
    mockWindowWidth = 1440
  })

  test('caps the whole controls column from the threaded wide flag and centers it', async () => {
    // The content must trust the threaded prop, not re-derive the layout:
    // the hook mock stays false while the prop is true.
    mockIsWideLayout = false
    await renderSection(insets, PLAYLIST, jest.fn(), false, true, undefined, makeMutable(1), true)
    const expectedWidth = getWideFullscreenColumnWidth(mockWindowWidth)

    const capped =
      screen.root?.queryAll(
        node => StyleSheet.flatten(node.props.style)?.maxWidth === expectedWidth,
      ) ?? []
    const column = capped[0]
    const style = StyleSheet.flatten(column?.props.style)

    expect(column).toBeTruthy()
    expect(expectedWidth).toBeLessThanOrEqual(WIDE_FULLSCREEN_COLUMN_WIDTH)
    expect(style?.maxWidth).toBe(expectedWidth)
    expect(style?.width).toBe('100%')
    expect(style?.alignSelf).toBe('center')
    // One coherent column wraps the progress block and the transport/actions.
    expect(capped).toHaveLength(1)
  })

  test('frames the shifted controls block to the centered wide composition', async () => {
    mockIsWideLayout = false
    await renderSection(insets, PLAYLIST, jest.fn(), false, true, undefined, makeMutable(1), true)
    const composition = getWidePlayerComposition(mockWindowWidth)

    const framed = screen.root?.queryAll(node => {
      const style = StyleSheet.flatten(node.props.style)

      return style?.width === composition.width && style?.alignSelf === 'center'
    })

    expect(framed).toHaveLength(1)
  })

  const findPinnedActions = (right = wideActionsClusterRight(0)) =>
    screen.root?.queryAll(node => {
      const style = StyleSheet.flatten(node.props.style)

      return (
        style?.position === 'absolute' &&
        typeof style.right === 'number' &&
        Math.abs(style.right - right) < 1e-6
      )
    })[0]

  test('pins the wide actions cluster to the composition right gutter without the content shift', async () => {
    mockIsWideLayout = false
    const morphProgress = makeMutable(1)
    await renderSection(
      insets,
      PLAYLIST,
      jest.fn(),
      false,
      true,
      undefined,
      makeMutable(1),
      true,
      morphProgress,
    )
    const pinned = findPinnedActions()
    if (!pinned) throw new Error('the wide actions cluster was not pinned')

    const style = StyleSheet.flatten(pinned.props.style)

    expect(style).toMatchObject({ height: MIN_TOUCH_TARGET, position: 'absolute' })
    expect(style?.right).toBeCloseTo(wideActionsClusterRight(0), 6)
    expect(style?.zIndex).toBeGreaterThan(0)
    expect(style?.transform).toBeUndefined()
    expect(pinned.props.pointerEvents).toBe('auto')
    expect(within(pinned).getByLabelText(OPEN_PLAYLIST_LABEL)).toBeTruthy()

    const expectedColumnWidth = getWideFullscreenColumnWidth(mockWindowWidth)
    const shiftedColumn = screen.root?.queryAll(node => {
      const nodeStyle = StyleSheet.flatten(node.props.style)

      return nodeStyle?.maxWidth === expectedColumnWidth && Array.isArray(nodeStyle.transform)
    })[0]
    if (!shiftedColumn) throw new Error('the shifted controls column was not found')

    expect(StyleSheet.flatten(shiftedColumn.props.style).transform).toEqual([
      { translateX: -getWideQueuePanelWidth(mockWindowWidth) / 2 },
    ])
  })

  test.each([0, 20])(
    'follows the wide queue gutter with the cluster visual inset (insets.right = %i)',
    async rightInset => {
      mockIsWideLayout = false
      const wideInsets = { left: 0, right: rightInset }
      await renderSection(
        wideInsets,
        PLAYLIST,
        jest.fn(),
        false,
        true,
        undefined,
        makeMutable(1),
        true,
      )
      const expectedRight = wideActionsClusterRight(rightInset)
      const pinned = findPinnedActions(expectedRight)
      if (!pinned) throw new Error('the wide actions cluster was not pinned to the queue gutter')

      const right = StyleSheet.flatten(pinned.props.style).right

      expect(right).toBeCloseTo(expectedRight, 6)
      // Shifted right from the raw queue gutter by the cluster's visual overshoot.
      expect(right).toBeLessThan(INDENTS.high + rightInset)
    },
  )

  test('tightens the wide actions cluster inter-button spacing to one indent step', async () => {
    mockIsWideLayout = false
    await renderSection(insets, PLAYLIST, jest.fn(), false, true, undefined, makeMutable(1), true)
    const pinned = findPinnedActions()
    if (!pinned) throw new Error('the wide actions cluster was not pinned')
    const slots = pinned.queryAll(node => {
      const style = StyleSheet.flatten(node.props.style)

      return (
        style?.marginHorizontal !== undefined &&
        (style?.width === PLAYER_TRANSPORT_SLOTS.side.size ||
          style?.width === PLAYER_TRANSPORT_SLOTS.center.size)
      )
    })

    expect(slots).toHaveLength(3)
    for (const slot of slots)
      expect(StyleSheet.flatten(slot.props.style).marginHorizontal).toBe(INDENTS.high)
  })

  test('keeps the narrow actions row on the shared transport slot spacing', async () => {
    mockIsWideLayout = false
    await renderSection(insets, PLAYLIST)
    const slots =
      screen.root?.queryAll(node => {
        const style = StyleSheet.flatten(node.props.style)

        return (
          style?.marginHorizontal !== undefined &&
          (style?.width === PLAYER_TRANSPORT_SLOTS.side.size ||
            style?.width === PLAYER_TRANSPORT_SLOTS.center.size)
        )
      }) ?? []

    expect(slots.map(slot => StyleSheet.flatten(slot.props.style).marginHorizontal)).toEqual([
      PLAYER_TRANSPORT_SLOTS.side.margin,
      PLAYER_TRANSPORT_SLOTS.center.margin,
      PLAYER_TRANSPORT_SLOTS.side.margin,
    ])
  })

  test('keeps the flow spacer of the actions row height so the column and fade geometry stay put', async () => {
    mockIsWideLayout = false
    await renderSection(insets, PLAYLIST, jest.fn(), false, true, undefined, makeMutable(1), true)
    const spacers = screen.root?.queryAll(node => {
      const style = StyleSheet.flatten(node.props.style)

      return style?.height === MIN_TOUCH_TARGET && node.props.pointerEvents === 'none'
    })

    expect(spacers ?? []).toHaveLength(1)
    expect(StyleSheet.flatten(createStyles(LightTheme).wideActionsSpacer)).toEqual({
      height: MIN_TOUCH_TARGET,
    })
  })

  test('keeps the narrow actions row unpinned even with right safe-area insets', async () => {
    mockIsWideLayout = false
    await renderSection({ left: 0, right: 20 }, PLAYLIST)

    expect(findPinnedActions(wideActionsClusterRight(20))).toBeUndefined()
  })

  test('keeps the narrow actions row centered in flow with no pinned cluster', async () => {
    mockIsWideLayout = false
    await renderSection(insets, PLAYLIST)

    expect(findPinnedActions()).toBeUndefined()
    const playlistButton = screen.getByLabelText(OPEN_PLAYLIST_LABEL)
    let node: null | typeof playlistButton = playlistButton
    while (node) {
      const ancestorStyle = StyleSheet.flatten(node.props.style)
      if (ancestorStyle?.flexDirection === 'row' && ancestorStyle?.justifyContent === 'center')
        break
      node = node.parent
    }

    expect(StyleSheet.flatten(node?.props.style)).toMatchObject({
      flexDirection: 'row',
      justifyContent: 'center',
    })
  })

  test('narrows the wide column to fit beside the queue panel on medium windows', async () => {
    mockWindowWidth = 960
    await renderSection(insets, PLAYLIST, jest.fn(), false, true, undefined, makeMutable(1), true)

    const expectedWidth = getWideFullscreenColumnWidth(mockWindowWidth)
    const capped =
      screen.root?.queryAll(
        node => StyleSheet.flatten(node.props.style)?.maxWidth === expectedWidth,
      ) ?? []

    expect(expectedWidth).toBeLessThan(WIDE_FULLSCREEN_COLUMN_WIDTH)
    expect(capped).toHaveLength(1)
  })

  test('keeps the narrow controls column uncapped', async () => {
    mockIsWideLayout = true
    try {
      await renderSection(insets)

      const capped =
        screen.root?.queryAll(
          node => StyleSheet.flatten(node.props.style)?.maxWidth === WIDE_FULLSCREEN_COLUMN_WIDTH,
        ) ?? []

      expect(capped).toHaveLength(0)
    } finally {
      mockIsWideLayout = false
    }
  })
})

describe('<PlayerControlsSection> vertical compensation', () => {
  test('inverts only the vertical axis anchored to the bottom center', async () => {
    const geometry = makeGeometry()
    const progressValue = 0.5
    const progress = makeMutable(progressValue)
    await renderSection(
      { left: 0, right: 0 },
      PLAYLIST,
      jest.fn(),
      false,
      true,
      undefined,
      progress,
    )

    const layer = screen.root?.queryAll(node => {
      const style = StyleSheet.flatten(node.props.style)

      return style?.transformOrigin === 'bottom center' && Array.isArray(style?.transform)
    })[0]
    const transform = StyleSheet.flatten(layer?.props.style)?.transform as Array<
      Record<string, number>
    >
    const [, , { scaleX }, { scaleY }] = getContainerTransformStyle(progressValue, geometry)

    expect(transform).toHaveLength(1)
    expect(transform[0].scaleY).toBeCloseTo(1 / scaleY, 6)
    expect(transform.some(entry => 'scaleX' in entry)).toBe(false)
    expect(scaleX).not.toBe(1)
  })
})
