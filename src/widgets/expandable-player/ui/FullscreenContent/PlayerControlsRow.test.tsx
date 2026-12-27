import { screen } from '@testing-library/react-native'
import { StyleSheet } from 'react-native'
import { renderWithProviders } from 'shared/mocks'
import { LightTheme } from 'shared/ui/theme'
import { createStyles } from '../ExpandablePlayer/styles'
import { PlayerControlsRow } from './PlayerControlsRow'

const STYLES = createStyles(LightTheme)

describe('<PlayerControlsRow> reserved transport row', () => {
  test('renders only the reserved row slot and lets touches pass through to the persistent transport', async () => {
    await renderWithProviders(<PlayerControlsRow styles={STYLES} />)

    const slot = screen.getByTestId('player-controls-row-slot')
    const row = slot.parent

    expect(StyleSheet.flatten(slot.props.style)).toMatchObject({
      height: STYLES.controlsRowSlot.height,
      width: STYLES.controlsRowSlot.width,
    })
    expect(StyleSheet.flatten(row?.props.style)).toMatchObject({
      marginBottom: STYLES.controlsRow.marginBottom,
    })
    expect(row?.props.pointerEvents).toBe('none')
    expect(screen.queryByRole('button')).toBeNull()
  })
})
