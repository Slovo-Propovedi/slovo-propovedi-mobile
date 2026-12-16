import { fireEvent, screen } from '@testing-library/react-native'
import { StyleSheet } from 'react-native'
import { renderWithProviders } from 'shared/mocks'
import { INDENTS } from 'shared/ui/theme'
import { SearchListItem } from './SearchListItem'

const TITLE = 'Плейлист веры'

const renderRow = (rowGutter?: number) =>
  renderWithProviders(<SearchListItem title={TITLE} onPress={jest.fn()} rowGutter={rowGutter} />)

describe('<SearchListItem>', () => {
  test('keeps the compact 12dp row gutter by default', async () => {
    await renderRow()

    expect(screen.getByRole('button', { name: TITLE })).toHaveStyle({
      marginHorizontal: INDENTS.middle,
    })
  })

  test('aligns the cover to a wider row gutter when rowGutter is set', async () => {
    await renderRow(24)

    expect(screen.getByRole('button', { name: TITLE })).toHaveStyle({ marginHorizontal: 24 })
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

    expect(StyleSheet.flatten(button.props.style).backgroundColor).toBeDefined()
    await fireEvent(button, 'focus')
    expect(onFocus).toHaveBeenCalledTimes(1)
  })
})
