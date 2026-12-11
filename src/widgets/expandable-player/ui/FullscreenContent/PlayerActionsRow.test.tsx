import { screen } from '@testing-library/react-native'
import { type ReactNode } from 'react'
import { StyleSheet } from 'react-native'
import { type AudioPlayerData } from 'entities/sermon'
import { renderWithProviders } from 'shared/mocks'
import { COLORS, LightTheme, PLAYER_ICON_ALPHA, withAlpha } from 'shared/ui/theme'
import { createStyles } from '../ExpandablePlayer/styles'
import { PlayerActionsRow } from './PlayerActionsRow'

const mockRepeatProps: Array<{ inactiveColor?: string }> = []
const mockMenuProps: Array<{ onboardingTargetId?: string }> = []
const mockTargets: string[] = []

jest.mock('features/onboarding', () => ({
  OnboardingTarget: ({ children, id }: { children: ReactNode; id: string }) => {
    mockTargets.push(id)

    return children
  },
}))

jest.mock('entities/player', () => {
  const { Text } = jest.requireActual('react-native')

  return {
    PlayerRepeatToggle: (props: { inactiveColor?: string }) => {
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
const INSETS = { left: 12, right: 20 }
const PLAYER_GUTTER = 20
const GUTTER_LEFT = PLAYER_GUTTER + INSETS.left
const GUTTER_RIGHT = PLAYER_GUTTER + INSETS.right
const CLUSTER_GAP = 32
const PLAYER_ICON_WHITE = withAlpha(COLORS.white, PLAYER_ICON_ALPHA)

const OPEN_PLAYLIST_LABEL = 'Открыть плейлист'
const BACK_TO_COVER_LABEL = 'Показать обложку'

const AUDIO: AudioPlayerData = {
  artist: 'Автор',
  artwork: null,
  audioUrl: 'https://example.com/a.mp3',
  id: 'sermon-1',
  title: 'T',
}

const renderRow = (isPlaylistOpen = false) =>
  renderWithProviders(
    <PlayerActionsRow
      audio={AUDIO}
      insets={INSETS}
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
      onOpenSoundSettings={jest.fn()}
      isPlaylistOpen={isPlaylistOpen}
    />,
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

  test('insets the row by one lateral gutter on top of the section gutter', async () => {
    await renderRow()

    const row = screen.root?.queryAll(
      node => StyleSheet.flatten(node.props.style)?.paddingLeft === GUTTER_LEFT,
    )[0]
    const style = StyleSheet.flatten(row?.props.style)

    expect(row).toBeTruthy()
    expect(style?.paddingLeft).toBe(GUTTER_LEFT)
    expect(style?.paddingRight).toBe(GUTTER_RIGHT)
  })

  test('centres the three buttons as one cluster with equal gaps', async () => {
    await renderRow()

    const row = screen.root?.queryAll(
      node => StyleSheet.flatten(node.props.style)?.paddingLeft === GUTTER_LEFT,
    )[0]
    const style = StyleSheet.flatten(row?.props.style)

    expect(style?.justifyContent).toBe('center')
    expect(style?.gap).toBe(CLUSTER_GAP)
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

  test('keeps the back-to-cover state in list mode', async () => {
    const { getByRole } = await renderRow(true)

    expect(getByRole('button', { name: BACK_TO_COVER_LABEL })).toBeTruthy()
  })
})
