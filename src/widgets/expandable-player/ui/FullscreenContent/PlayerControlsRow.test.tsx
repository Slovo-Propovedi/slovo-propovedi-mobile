import { screen } from '@testing-library/react-native'
import { type ReactNode } from 'react'
import { StyleSheet } from 'react-native'
import { renderWithProviders } from 'shared/mocks'
import { LightTheme } from 'shared/ui/theme'
import { createStyles } from '../ExpandablePlayer/styles'
import { PlayerControlsRow } from './PlayerControlsRow'
import { playerLateralGutterEdge } from './playerLateralGutter'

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
    SermonPlayerControls: ({ variant }: { variant?: string }) => (
      <Text>{`transport-${variant}`}</Text>
    ),
  }
})

// The row must not render these any more; the mocks keep the old imports from
// crashing if a sibling is accidentally brought back.
jest.mock('./PlayerMenuAnchor', () => {
  const { Text } = jest.requireActual('react-native')

  return { PlayerMenuAnchor: () => <Text>menu</Text> }
})

const STYLES = createStyles(LightTheme)
const INSETS = { left: 12, right: 20 }
const GUTTER_LEFT = playerLateralGutterEdge(INSETS.left)
const GUTTER_RIGHT = playerLateralGutterEdge(INSETS.right)

const renderRow = () =>
  renderWithProviders(
    <PlayerControlsRow
      insets={INSETS}
      styles={STYLES}
      stopSeek={jest.fn()}
      startSeek={jest.fn()}
    />,
  )

describe('<PlayerControlsRow> layout', () => {
  beforeEach(() => {
    mockTargets.length = 0
  })

  test('renders the transport trio only', async () => {
    await renderRow()

    expect(screen.getByText('transport-fullscreen')).toBeTruthy()
    expect(screen.queryByText('repeat')).toBeNull()
    expect(screen.queryByText('menu')).toBeNull()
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

  test('registers only the transport target', async () => {
    await renderRow()

    expect(mockTargets).toEqual(['player-fullscreen.controls'])
  })
})
