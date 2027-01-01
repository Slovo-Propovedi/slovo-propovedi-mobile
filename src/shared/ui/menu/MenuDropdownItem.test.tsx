import { screen } from '@testing-library/react-native'
import { StyleSheet } from 'react-native'
import { renderWithProviders } from '../../mocks/renderWithProviders'
import { LightTheme } from '../theme/constants'
import { INDENTS } from '../theme/themed'
import { MenuDropdownItem } from './MenuDropdownItem'
import { type MenuItem } from './menuTypes'

const COMPACT_ROW_PADDING_VERTICAL = 10
const MIN_TOUCH_TARGET = 44

const renderItem = (item: MenuItem) =>
  renderWithProviders(<MenuDropdownItem item={item} theme={LightTheme} onClose={jest.fn()} />)

const rowStyle = () => StyleSheet.flatten(screen.getByRole('button').props.style)

describe('<MenuDropdownItem>', () => {
  test('renders a row without subtitle with compact single-line padding', async () => {
    await renderItem({ onPress: jest.fn(), text: 'Пункт' })

    expect(rowStyle()).toMatchObject({
      minHeight: MIN_TOUCH_TARGET,
      paddingHorizontal: INDENTS.medium,
      paddingVertical: COMPACT_ROW_PADDING_VERTICAL,
    })
  })

  test('keeps the two-line padding when a subtitle is present', async () => {
    await renderItem({ onPress: jest.fn(), subtitle: 'Подпись', text: 'Пункт' })

    expect(rowStyle()).toMatchObject({ paddingVertical: INDENTS.medium })
  })
})
