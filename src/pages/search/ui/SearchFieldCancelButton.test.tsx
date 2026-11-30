import { fireEvent, screen } from '@testing-library/react-native'
import { renderWithProviders } from 'shared/mocks'
import { SearchFieldCancelButton } from './SearchFieldCancelButton'

const CANCEL_LABEL = 'Закрыть поиск'

const renderButton = async (isActive: boolean, onPress: () => void) =>
  await renderWithProviders(<SearchFieldCancelButton onPress={onPress} isActive={isActive} />)

describe('<SearchFieldCancelButton>', () => {
  test('renders an accessible cancel control', async () => {
    await renderButton(true, jest.fn())

    expect(screen.getByLabelText(CANCEL_LABEL)).toBeTruthy()
  })

  test('calls onPress when active', async () => {
    const onPress = jest.fn()
    await renderButton(true, onPress)

    await fireEvent.press(screen.getByLabelText(CANCEL_LABEL))

    expect(onPress).toHaveBeenCalledTimes(1)
  })

  test('is hidden and not pressable when inactive', async () => {
    const onPress = jest.fn()
    await renderButton(false, onPress)
    const button = screen.getByLabelText(CANCEL_LABEL)

    expect(button).toBeDisabled()
    expect(button).toHaveStyle({ opacity: 0 })

    await fireEvent.press(button)

    expect(onPress).not.toHaveBeenCalled()
  })
})
