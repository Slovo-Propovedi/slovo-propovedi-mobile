import { fireEvent } from '@testing-library/react-native'
import { type AudioPlayerData, type SermonData } from 'entities/sermon'
import { renderWithProviders } from 'shared/mocks'
import { ReplacePlaybackDialog } from './ReplacePlaybackDialog'

const TITLE = 'Заменить текущее воспроизведение?'
const REPLACE_LABEL = 'заменить:'
const NEW_LABEL = 'на:'
const CONFIRM_TEXT = 'Заменить'
const CANCEL_TEXT = 'Отмена'
const CURRENT_TITLE = 'Текущая проповедь'
const CURRENT_ARTIST = 'Текущий автор'
const NEW_TITLE = 'Новая проповедь'
const NEW_ARTIST = 'Новый автор'

const CURRENT: AudioPlayerData = {
  artist: CURRENT_ARTIST,
  artwork: null,
  audioUrl: 'https://example.com/current.mp3',
  id: 'current-1',
  title: CURRENT_TITLE,
}

const NEXT: SermonData = {
  artist: NEW_ARTIST,
  artwork: null,
  audioUrl: 'https://example.com/next.mp3',
  id: 'next-1',
  title: NEW_TITLE,
}

const renderDialog = () =>
  renderWithProviders(
    <ReplacePlaybackDialog
      visible
      newSermon={NEXT}
      onCancel={jest.fn()}
      onConfirm={jest.fn()}
      currentSermon={CURRENT}
    />,
  )

describe('<ReplacePlaybackDialog>', () => {
  test('renders the title and both actions', async () => {
    const { getByText } = await renderDialog()

    expect(getByText(TITLE)).toBeTruthy()
    expect(getByText(CONFIRM_TEXT)).toBeTruthy()
    expect(getByText(CANCEL_TEXT)).toBeTruthy()
  })

  test('renders the current and the new sermon under their labels', async () => {
    const { getByText } = await renderDialog()

    expect(getByText(REPLACE_LABEL)).toBeTruthy()
    expect(getByText(CURRENT_TITLE)).toBeTruthy()
    expect(getByText(CURRENT_ARTIST)).toBeTruthy()
    expect(getByText(NEW_LABEL)).toBeTruthy()
    expect(getByText(NEW_TITLE)).toBeTruthy()
    expect(getByText(NEW_ARTIST)).toBeTruthy()
  })

  test('confirm fires onConfirm', async () => {
    const onConfirm = jest.fn()
    const { getByText } = await renderWithProviders(
      <ReplacePlaybackDialog
        visible
        newSermon={NEXT}
        onCancel={jest.fn()}
        onConfirm={onConfirm}
        currentSermon={CURRENT}
      />,
    )

    fireEvent.press(getByText(CONFIRM_TEXT))

    expect(onConfirm).toHaveBeenCalledTimes(1)
  })

  test('cancel fires onCancel', async () => {
    const onCancel = jest.fn()
    const { getByText } = await renderWithProviders(
      <ReplacePlaybackDialog
        visible
        newSermon={NEXT}
        onCancel={onCancel}
        onConfirm={jest.fn()}
        currentSermon={CURRENT}
      />,
    )

    fireEvent.press(getByText(CANCEL_TEXT))

    expect(onCancel).toHaveBeenCalledTimes(1)
  })
})
