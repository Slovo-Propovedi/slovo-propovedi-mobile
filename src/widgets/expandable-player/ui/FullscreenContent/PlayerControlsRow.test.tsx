import { screen } from '@testing-library/react-native'
import { type ReactNode } from 'react'
import { StyleSheet } from 'react-native'
import { renderWithProviders } from 'shared/mocks'
import { INDENTS, LightTheme } from 'shared/ui/theme'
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
// The section now owns the single lateral gutter; the row adds no second copy.
const SECTION_GUTTER = playerLateralGutterEdge(0)

const renderRow = () =>
  renderWithProviders(
    <PlayerControlsRow styles={STYLES} stopSeek={jest.fn()} startSeek={jest.fn()} />,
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

  test('leaves the lateral gutter to the section instead of doubling it', async () => {
    await renderRow()

    const row = screen.root?.queryAll(
      node => StyleSheet.flatten(node.props.style)?.flexDirection === 'row',
    )[0]
    const style = StyleSheet.flatten(row?.props.style)

    expect(row).toBeTruthy()
    expect(style?.paddingLeft).toBeUndefined()
    expect(style?.paddingRight).toBeUndefined()
    expect(SECTION_GUTTER).toBe(INDENTS.highest)
  })

  test('registers only the transport target', async () => {
    await renderRow()

    expect(mockTargets).toEqual(['player-fullscreen.controls'])
  })
})
