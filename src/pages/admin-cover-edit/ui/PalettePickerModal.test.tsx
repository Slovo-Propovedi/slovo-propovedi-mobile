import { fireEvent, screen } from '@testing-library/react-native'
import { BRAND_COLOR } from 'shared/brand'
import { renderWithProviders } from 'shared/mocks'
import { PalettePickerModal } from './PalettePickerModal'

const WHEEL_LABEL = 'Круг выбора оттенка'
const DONE_LABEL = 'Готово'

describe('<PalettePickerModal>', () => {
  test('renders the standard hue wheel and commits the picked color', async () => {
    const onSelect = jest.fn()
    const onClose = jest.fn()
    await renderWithProviders(
      <PalettePickerModal
        visible
        onClose={onClose}
        onSelect={onSelect}
        selectedColor={BRAND_COLOR}
      />,
    )

    expect(screen.getByLabelText(WHEEL_LABEL)).toBeTruthy()
    expect(screen.getByLabelText('Яркость')).toBeTruthy()

    fireEvent.press(screen.getByLabelText(DONE_LABEL))

    expect(onSelect).toHaveBeenCalledWith(expect.stringMatching(/^#[0-9a-f]{6}$/))
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  test('starts from the selected color', async () => {
    await renderWithProviders(
      <PalettePickerModal
        visible
        onClose={jest.fn()}
        onSelect={jest.fn()}
        selectedColor='#3366cc'
      />,
    )

    expect(screen.getByText('#3366cc')).toBeTruthy()
  })
})
