import { screen } from '@testing-library/react-native'
import { type ReactNode } from 'react'
import { StyleSheet } from 'react-native'
import { type AudioPlayerData } from 'entities/sermon'
import { renderWithProviders } from 'shared/mocks'
import { COLORS, INDENTS, LightTheme, PLAYER_ICON_ALPHA, withAlpha } from 'shared/ui/theme'
import { createStyles } from '../ExpandablePlayer/styles'
import { PlayerControlsRow } from './PlayerControlsRow'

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
    SermonPlayerControls: ({ variant }: { variant?: string }) => (
      <Text>{`transport-${variant}`}</Text>
    ),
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
const GUTTER_LEFT = INDENTS.medium + INSETS.left
const GUTTER_RIGHT = INDENTS.medium + INSETS.right
const PLAYER_ICON_WHITE = withAlpha(COLORS.white, PLAYER_ICON_ALPHA)

const AUDIO: AudioPlayerData = {
  artist: 'Автор',
  artwork: null,
  audioUrl: 'https://example.com/a.mp3',
  id: 'sermon-1',
  title: 'T',
}

const renderRow = () =>
  renderWithProviders(
    <PlayerControlsRow
      audio={AUDIO}
      insets={INSETS}
      styles={STYLES}
      isCached={false}
      showMenu={false}
      visualState='cloud'
      stopSeek={jest.fn()}
      startSeek={jest.fn()}
      setShowMenu={jest.fn()}
      onShowDetails={jest.fn()}
      onToggleCache={jest.fn()}
      onOpenSoundSettings={jest.fn()}
    />,
  )

describe('<PlayerControlsRow> layout', () => {
  beforeEach(() => {
    mockRepeatProps.length = 0
    mockMenuProps.length = 0
    mockTargets.length = 0
  })

  test('orders repeat, the transport trio and the menu anchor in the transport row', async () => {
    await renderRow()

    const tree = JSON.stringify(screen.toJSON())

    expect(tree.indexOf('repeat')).toBeLessThan(tree.indexOf('transport-fullscreen'))
    expect(tree.indexOf('transport-fullscreen')).toBeLessThan(tree.indexOf('menu'))
  })

  test('keeps the trio centered between two equal side slots', async () => {
    await renderRow()

    const sideSlots = screen.root?.queryAll(
      node => StyleSheet.flatten(node.props.style)?.flex === 1,
    )

    expect(sideSlots).toHaveLength(2)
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

  test('registers the repeat and transport targets and hands the menu its target id', async () => {
    await renderRow()

    expect(mockTargets).toEqual(
      expect.arrayContaining(['player-fullscreen.repeat', 'player-fullscreen.controls']),
    )
    expect(mockMenuProps[0]?.onboardingTargetId).toBe('player-fullscreen.menu')
  })
})

describe('<PlayerControlsRow> tints', () => {
  beforeEach(() => {
    mockRepeatProps.length = 0
  })

  test('tints repeat with the translucent player white', async () => {
    await renderRow()

    expect(mockRepeatProps[0]?.inactiveColor).toBe(PLAYER_ICON_WHITE)
  })
})
