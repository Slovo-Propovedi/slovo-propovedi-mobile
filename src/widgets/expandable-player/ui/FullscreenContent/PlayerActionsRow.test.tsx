import { screen } from '@testing-library/react-native'
import { createRef, type ReactNode } from 'react'
import { StyleSheet, type ViewInstance } from 'react-native'
import * as Reanimated from 'react-native-reanimated'
import { makeMutable, type SharedValue } from 'react-native-reanimated'
import { type AudioPlayerData } from 'entities/sermon'
import { renderWithProviders } from 'shared/mocks'
import { PLAYER_TRANSPORT_SLOTS } from 'shared/ui/layout'
import { COLORS, INDENTS, LightTheme, PLAYER_ICON_ALPHA, withAlpha } from 'shared/ui/theme'
import { type ExpandFlightGeometry, ExpandFlightProvider } from '../../model/expandFlightContext'
import { createStyles } from '../ExpandablePlayer/styles'
import { ExpandStagingContext } from './expandStagingContext'
import { PlayerActionsRow } from './PlayerActionsRow'

const mockRepeatProps: Array<{ inactiveColor?: string; showActiveCircle?: boolean }> = []
const mockMenuProps: Array<{ onboardingTargetId?: string }> = []
const mockTargets: string[] = []

jest.mock('shared/ui/layout', () => ({
  ...jest.requireActual('shared/ui/layout'),
  useIsWideLayout: () => false,
}))

jest.mock('features/onboarding', () => ({
  OnboardingTarget: ({ children, id }: { children: ReactNode; id: string }) => {
    mockTargets.push(id)

    return children
  },
}))

jest.mock('entities/player', () => {
  const { Text } = jest.requireActual('react-native')

  return {
    PlayerRepeatToggle: (props: { inactiveColor?: string; showActiveCircle?: boolean }) => {
      mockRepeatProps.push(props)

      return <Text>repeat</Text>
    },
  }
})

jest.mock('./PlayerMenuAnchor', () => {
  const { Text } = jest.requireActual('react-native')

  return {
    PlayerMenuAnchor: (props: { onboardingTargetId?: string }) => {
      mockMenuProps.push(props)

      return <Text>menu</Text>
    },
  }
})

const STYLES = createStyles(LightTheme)
const PLAYER_ICON_WHITE = withAlpha(COLORS.white, PLAYER_ICON_ALPHA)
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
// Transport geometry the actions row mirrors: its slots must reproduce these
// exact widths and margins so each button lands in a transport column.
const SIDE_SLOT = PLAYER_TRANSPORT_SLOTS.side
const CENTER_SLOT = PLAYER_TRANSPORT_SLOTS.center
const ROW_WIDTH = 402

interface SlotGeometry {
  margin: number
  width: number
}

const TRANSPORT_SLOTS: SlotGeometry[] = [
  { margin: SIDE_SLOT.margin, width: SIDE_SLOT.size },
  { margin: CENTER_SLOT.margin, width: CENTER_SLOT.size },
  { margin: SIDE_SLOT.margin, width: SIDE_SLOT.size },
]

// Mirrors the flex centring of a row: the group is centred, then every slot
// centre is derived from its width and margins. Both rows run this same
// geometry, so equal inputs must produce equal x-centres for any row width.
const slotCenters = (slots: SlotGeometry[], rowWidth: number) => {
  const total = slots.reduce((sum, slot) => sum + slot.width + slot.margin * 2, 0)
  let cursor = (rowWidth - total) / 2

  return slots.map(slot => {
    cursor += slot.margin
    const center = cursor + slot.width / 2
    cursor += slot.width + slot.margin

    return center
  })
}

const OPEN_PLAYLIST_LABEL = 'Открыть плейлист'
const BACK_TO_COVER_LABEL = 'Показать обложку'

const AUDIO: AudioPlayerData = {
  artist: 'Автор',
  artwork: null,
  audioUrl: 'https://example.com/a.mp3',
  id: 'sermon-1',
  title: 'T',
}

const Row = ({
  isPlaylistOpen = false,
  isWideCluster = false,
  playlistToggleRef,
}: {
  isPlaylistOpen?: boolean
  isWideCluster?: boolean
  playlistToggleRef?: React.RefObject<null | ViewInstance>
}) => (
  <PlayerActionsRow
    audio={AUDIO}
    styles={STYLES}
    canOpenPlaylist
    isCached={false}
    showMenu={false}
    visualState='cloud'
    setShowMenu={jest.fn()}
    onShowDetails={jest.fn()}
    onToggleCache={jest.fn()}
    onOpenPlaylist={jest.fn()}
    playlistCoverColor='#445566'
    isWideCluster={isWideCluster}
    onOpenSoundSettings={jest.fn()}
    isPlaylistOpen={isPlaylistOpen}
    playlistToggleRef={playlistToggleRef}
  />
)

const renderRow = (
  isPlaylistOpen = false,
  playlistToggleRef?: React.RefObject<null | ViewInstance>,
  progress?: SharedValue<number>,
  isWideCluster = false,
) =>
  renderWithProviders(
    <ExpandFlightProvider value={makeGeometry()}>
      {progress ? (
        <ExpandStagingContext.Provider value={{ isSettled: false, progress, reducedMotion: false }}>
          <Row
            isWideCluster={isWideCluster}
            isPlaylistOpen={isPlaylistOpen}
            playlistToggleRef={playlistToggleRef}
          />
        </ExpandStagingContext.Provider>
      ) : (
        <Row
          isWideCluster={isWideCluster}
          isPlaylistOpen={isPlaylistOpen}
          playlistToggleRef={playlistToggleRef}
        />
      )}
    </ExpandFlightProvider>,
  )

describe('<PlayerActionsRow>', () => {
  beforeEach(() => {
    mockRepeatProps.length = 0
    mockMenuProps.length = 0
    mockTargets.length = 0
  })

  test('orders repeat, the playlist toggle and the song-menu anchor', async () => {
    await renderRow()

    const tree = JSON.stringify(screen.toJSON())

    expect(tree.indexOf('repeat')).toBeLessThan(tree.indexOf(OPEN_PLAYLIST_LABEL))
    expect(tree.indexOf(OPEN_PLAYLIST_LABEL)).toBeLessThan(tree.indexOf('menu'))
  })

  test('lets the section own the lateral gutter instead of doubling it', async () => {
    await renderRow()

    const row = screen.root?.queryAll(
      node => StyleSheet.flatten(node.props.style)?.flexDirection === 'row',
    )[0]
    const style = StyleSheet.flatten(row?.props.style)

    expect(row).toBeTruthy()
    expect(style?.paddingLeft).toBeUndefined()
    expect(style?.paddingRight).toBeUndefined()
  })

  test('lays the buttons out in the transport row instead of a gapped cluster', async () => {
    await renderRow()

    const row = screen.root?.queryAll(node => {
      const style = StyleSheet.flatten(node.props.style)

      return style?.flexDirection === 'row' && style?.justifyContent === 'center'
    })[0]
    const style = StyleSheet.flatten(row?.props.style)

    expect(style?.flexDirection).toBe('row')
    expect(style?.justifyContent).toBe('center')
    expect(style?.gap).toBeUndefined()
  })

  test('reproduces the transport slots, so each button sits under its transport twin', async () => {
    await renderRow()

    const slots =
      screen.root?.queryAll(node => {
        const style = StyleSheet.flatten(node.props.style)

        // Slot nodes carry a `marginHorizontal`; a control may share the slot
        // width (the playlist toggle box), so width alone is ambiguous.
        return (
          style?.marginHorizontal !== undefined &&
          (style?.width === SIDE_SLOT.size || style?.width === CENTER_SLOT.size)
        )
      }) ?? []
    const geometry = slots.map(node => {
      const style = StyleSheet.flatten(node.props.style)

      return { margin: style?.marginHorizontal, width: style?.width }
    })

    expect(geometry).toEqual(TRANSPORT_SLOTS)
    expect(slotCenters(geometry, ROW_WIDTH)).toEqual(slotCenters(TRANSPORT_SLOTS, ROW_WIDTH))
  })

  test('tightens the slot margins when pinned in the wide actions cluster', async () => {
    await renderRow(false, undefined, undefined, true)
    const slots =
      screen.root?.queryAll(node => {
        const style = StyleSheet.flatten(node.props.style)

        return (
          style?.marginHorizontal !== undefined &&
          (style?.width === SIDE_SLOT.size || style?.width === CENTER_SLOT.size)
        )
      }) ?? []

    expect(slots).toHaveLength(3)
    for (const slot of slots)
      expect(StyleSheet.flatten(slot.props.style).marginHorizontal).toBe(INDENTS.high)
  })

  test('registers the repeat and playlist targets and hands the menu its target id', async () => {
    await renderRow()

    expect(mockTargets).toEqual(
      expect.arrayContaining(['player-fullscreen.repeat', 'player-fullscreen.playlist']),
    )
    expect(mockMenuProps[0]?.onboardingTargetId).toBe('player-fullscreen.menu')
  })

  test('tints repeat with the translucent player white', async () => {
    await renderRow()

    expect(mockRepeatProps[0]?.inactiveColor).toBe(PLAYER_ICON_WHITE)
  })

  test('asks repeat for its active-state circle', async () => {
    await renderRow()

    expect(mockRepeatProps[0]?.showActiveCircle).toBe(true)
  })

  test('keeps the back-to-cover state in list mode', async () => {
    const { getByRole } = await renderRow(true)

    expect(getByRole('button', { name: BACK_TO_COVER_LABEL })).toBeTruthy()
  })

  test('forwards a focus ref to the playlist toggle', async () => {
    const playlistToggleRef = createRef<ViewInstance>()

    await renderRow(false, playlistToggleRef)

    expect(playlistToggleRef.current).not.toBeNull()
  })

  test('stages the queue from play, then spreads repeat and menu from the queue slot', async () => {
    interface SlotStyle {
      opacity: number
      transform: Array<Record<string, number>>
    }
    const worklets: Array<() => SlotStyle> = []
    const spy = jest.spyOn(Reanimated, 'useAnimatedStyle').mockImplementation(((
      worklet: () => SlotStyle,
    ) => {
      worklets.push(worklet)

      return {}
    }) as unknown as typeof Reanimated.useAnimatedStyle)
    const progress = makeMutable(0.8) as SharedValue<number>
    const restTransform = [{ translateX: 0 }, { translateY: 0 }, { scaleX: 1 }, { scaleY: 1 }]

    try {
      await renderRow(false, undefined, progress)

      expect(worklets).toHaveLength(3)
      for (const worklet of worklets) expect(worklet().opacity).toBe(0)

      progress.value = 0.9
      for (const worklet of worklets) expect(worklet().opacity).toBe(0)

      progress.value = 0.95
      expect(worklets[0]().opacity).toBe(0)
      expect(worklets[0]().transform[0].translateX).toBeGreaterThan(0)
      expect(worklets[1]().opacity).toBe(1)
      expect(worklets[2]().opacity).toBe(0)
      expect(worklets[2]().transform[0].translateX).toBeLessThan(0)

      progress.value = 1
      for (const worklet of worklets)
        expect(worklet()).toEqual({ opacity: 1, transform: restTransform })
    } finally {
      spy.mockRestore()
    }
  })
})
