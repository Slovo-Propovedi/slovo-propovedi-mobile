import { fireEvent, screen } from '@testing-library/react-native'
import { StyleSheet } from 'react-native'
import { renderWithProviders } from 'shared/mocks'
import { LIST_ROW_TINT_TEST_ID } from 'shared/ui'
import { INDENTS } from 'shared/ui/theme'
import { SearchListItem } from './SearchListItem'

const TITLE = 'Плейлист веры'

const renderRow = (rowGutter?: number) =>
  renderWithProviders(<SearchListItem title={TITLE} onPress={jest.fn()} rowGutter={rowGutter} />)

describe('<SearchListItem>', () => {
  test('keeps the row full-bleed with the compact content inset', async () => {
    await renderRow()

    const row = screen.getByRole('button', { name: TITLE })
    expect(row).toHaveStyle({ paddingHorizontal: INDENTS.high })
    expect(StyleSheet.flatten(row.props.style).marginHorizontal).toBeUndefined()
  })

  test('folds a wider row gutter into the full-bleed content inset', async () => {
    await renderRow(24)

    const row = screen.getByRole('button', { name: TITLE })
    expect(row).toHaveStyle({ paddingHorizontal: INDENTS.high + INDENTS.middle })
    expect(StyleSheet.flatten(row.props.style).marginHorizontal).toBeUndefined()
  })

  test('wires a list focus gate: highlight, focus handler and roving stop', async () => {
    const onFocus = jest.fn()
    const listFocus = {
      highlighted: true,
      native: { focusable: true, nextFocusDown: 12 },
      onFocus,
      tabIndex: -1 as const,
    }
    await renderWithProviders(
      <SearchListItem title={TITLE} onPress={jest.fn()} listFocus={listFocus} />,
    )
    const button = screen.getByRole('button', { name: TITLE })

    const tintStyle = StyleSheet.flatten(screen.getByTestId(LIST_ROW_TINT_TEST_ID).props.style)
    expect(tintStyle.backgroundColor).toBeDefined()
    expect(tintStyle).toMatchObject({ left: INDENTS.middle, right: INDENTS.middle })
    await fireEvent(button, 'focus')
    expect(onFocus).toHaveBeenCalledTimes(1)
  })
})
