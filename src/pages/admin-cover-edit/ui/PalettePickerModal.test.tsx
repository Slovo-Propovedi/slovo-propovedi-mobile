import { fireEvent, screen } from '@testing-library/react-native'
import { BRAND_COLOR } from 'shared/brand'
import { renderWithProviders } from 'shared/mocks'
import { PalettePickerModal } from './PalettePickerModal'

describe('<PalettePickerModal>', () => {
  test('selects a swatch and closes', async () => {
    const onSelect = jest.fn()
    const onClose = jest.fn()
    await renderWithProviders(
      <PalettePickerModal visible onClose={onClose} onSelect={onSelect} selectedColor={null} />,
    )

    fireEvent.press(screen.getByLabelText(`Цвет ${BRAND_COLOR}`))

    expect(onSelect).toHaveBeenCalledWith(BRAND_COLOR)
    expect(onClose).toHaveBeenCalledTimes(1)
  })
})
