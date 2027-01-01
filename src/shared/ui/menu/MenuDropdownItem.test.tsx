import { screen } from '@testing-library/react-native'
import { StyleSheet } from 'react-native'
import { renderWithProviders } from '../../mocks/renderWithProviders'
import { LightTheme } from '../theme/constants'
import { FONT_SIZES } from '../theme/themed'
import { MenuDropdownItem } from './MenuDropdownItem'
import { type MenuItem } from './menuTypes'

const COMPACT_ROW_PADDING_VERTICAL = 22
const MIN_TOUCH_TARGET = 44

const renderItem = (item: MenuItem, edge?: { isFirst?: boolean; isLast?: boolean }) =>
  renderWithProviders(
    <MenuDropdownItem item={item} theme={LightTheme} onClose={jest.fn()} {...edge} />,
  )

const rowStyle = () => StyleSheet.flatten(screen.getByRole('button').props.style)

describe('<MenuDropdownItem>', () => {
  test('renders a row without subtitle with compact single-line padding', async () => {
    await renderItem({ onPress: jest.fn(), text: 'Пункт' })

    expect(rowStyle()).toMatchObject({
      minHeight: MIN_TOUCH_TARGET,
      paddingHorizontal: 32,
      paddingVertical: COMPACT_ROW_PADDING_VERTICAL,
    })
  })

  test('keeps the two-line padding when a subtitle is present', async () => {
    await renderItem({ onPress: jest.fn(), subtitle: 'Подпись', text: 'Пункт' })

    expect(rowStyle()).toMatchObject({ paddingVertical: 28 })
  })

  test('drops the top padding on the first row so the container inset is the edge gap', async () => {
    await renderItem({ onPress: jest.fn(), text: 'Пункт' }, { isFirst: true })

    expect(rowStyle()).toMatchObject({
      paddingHorizontal: 32,
      paddingTop: 0,
      paddingVertical: COMPACT_ROW_PADDING_VERTICAL,
    })
  })

  test('drops the bottom padding on the last row', async () => {
    await renderItem({ onPress: jest.fn(), text: 'Пункт' }, { isLast: true })

    expect(rowStyle()).toMatchObject({
      paddingBottom: 0,
      paddingHorizontal: 32,
      paddingVertical: COMPACT_ROW_PADDING_VERTICAL,
    })
  })

  test('keeps the md font size for the row title', async () => {
    await renderItem({ onPress: jest.fn(), text: 'Пункт' })

    expect(screen.getByText('Пункт')).toHaveStyle({ fontSize: FONT_SIZES.md })
  })

  test('collapses both edge paddings for a single-row menu', async () => {
    await renderItem({ onPress: jest.fn(), text: 'Пункт' }, { isFirst: true, isLast: true })

    expect(rowStyle()).toMatchObject({ paddingBottom: 0, paddingTop: 0 })
  })

  test('drops only the edge side on a two-line first or last row', async () => {
    await renderItem({ onPress: jest.fn(), subtitle: 'Подпись', text: 'Первый' }, { isFirst: true })
    expect(rowStyle()).toMatchObject({ paddingTop: 0, paddingVertical: 28 })

    await renderItem(
      { onPress: jest.fn(), subtitle: 'Подпись', text: 'Последний' },
      { isLast: true },
    )
    expect(rowStyle()).toMatchObject({ paddingBottom: 0, paddingVertical: 28 })
  })
})
