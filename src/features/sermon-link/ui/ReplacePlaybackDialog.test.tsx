import { fireEvent } from '@testing-library/react-native'
import { renderWithProviders } from 'shared/mocks'
import { ReplacePlaybackDialog } from './ReplacePlaybackDialog'

const TITLE = 'Заменить текущее воспроизведение?'
const CONFIRM_TEXT = 'Заменить'
const CANCEL_TEXT = 'Отмена'

describe('<ReplacePlaybackDialog>', () => {
  test('renders the title and both actions', async () => {
    const { getByText } = await renderWithProviders(
      <ReplacePlaybackDialog visible onCancel={jest.fn()} onConfirm={jest.fn()} />,
    )

    expect(getByText(TITLE)).toBeTruthy()
    expect(getByText(CONFIRM_TEXT)).toBeTruthy()
    expect(getByText(CANCEL_TEXT)).toBeTruthy()
  })

  test('confirm fires onConfirm', async () => {
    const onConfirm = jest.fn()
    const { getByText } = await renderWithProviders(
      <ReplacePlaybackDialog visible onCancel={jest.fn()} onConfirm={onConfirm} />,
    )

    fireEvent.press(getByText(CONFIRM_TEXT))

    expect(onConfirm).toHaveBeenCalledTimes(1)
  })

  test('cancel fires onCancel', async () => {
    const onCancel = jest.fn()
    const { getByText } = await renderWithProviders(
      <ReplacePlaybackDialog visible onCancel={onCancel} onConfirm={jest.fn()} />,
    )

    fireEvent.press(getByText(CANCEL_TEXT))

    expect(onCancel).toHaveBeenCalledTimes(1)
  })
})
