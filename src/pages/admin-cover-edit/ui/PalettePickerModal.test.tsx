import { fireEvent, screen } from '@testing-library/react-native'
import { BRAND_COLOR } from 'shared/brand'
import { renderWithProviders } from 'shared/mocks'
import { PALETTE_GESTURE_ROOT_TEST_ID, PalettePickerModal } from './PalettePickerModal'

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

  test('renders a close X that closes the modal', async () => {
    const onClose = jest.fn()
    await renderWithProviders(
      <PalettePickerModal
        visible
        onClose={onClose}
        onSelect={jest.fn()}
        selectedColor={BRAND_COLOR}
      />,
    )

    await fireEvent.press(screen.getByLabelText('Закрыть'))

    expect(onClose).toHaveBeenCalledTimes(1)
  })

  test('wraps the hue and brightness gestures in a gesture-handler root', async () => {
    // Same modal-root requirement as the sampling overlay: without a gesture
    // root inside the native Modal the wheel and slider never receive a pan.
    await renderWithProviders(
      <PalettePickerModal
        visible
        onClose={jest.fn()}
        onSelect={jest.fn()}
        selectedColor={BRAND_COLOR}
      />,
    )

    expect(screen.getByTestId(PALETTE_GESTURE_ROOT_TEST_ID)).toBeTruthy()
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
