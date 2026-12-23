import { fireEvent, screen } from '@testing-library/react-native'
import { renderWithProviders } from 'shared/mocks'
import { ServerUrlChangeDialog } from './ServerUrlChangeDialog'

const TITLE = 'Смена URL сервера'
const CLOSE_LABEL = 'Закрыть'
const NEW_URL = 'https://api.example.com'

describe('<ServerUrlChangeDialog>', () => {
  test('renders the title and the new URL', async () => {
    await renderWithProviders(
      <ServerUrlChangeDialog visible newUrl={NEW_URL} onCancel={jest.fn()} onConfirm={jest.fn()} />,
    )

    expect(screen.getByText(TITLE)).toBeTruthy()
    expect(screen.getByText(NEW_URL)).toBeTruthy()
  })

  test('renders a close X that cancels the change', async () => {
    const onCancel = jest.fn()
    const onConfirm = jest.fn()
    await renderWithProviders(
      <ServerUrlChangeDialog visible newUrl={NEW_URL} onCancel={onCancel} onConfirm={onConfirm} />,
    )

    await fireEvent.press(screen.getByLabelText(CLOSE_LABEL))

    expect(onCancel).toHaveBeenCalledTimes(1)
    expect(onConfirm).not.toHaveBeenCalled()
  })
})
