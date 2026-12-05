import { screen } from '@testing-library/react-native'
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
})
