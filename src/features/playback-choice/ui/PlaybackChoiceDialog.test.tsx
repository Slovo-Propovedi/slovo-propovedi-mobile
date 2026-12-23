import { fireEvent } from '@testing-library/react-native'
import { type PlaylistData } from 'entities/playlist'
import { renderWithProviders } from 'shared/mocks'
import { PlaybackChoiceDialog } from './PlaybackChoiceDialog'

const WITHOUT_PLAYLIST_TEXT = 'Слушать без плейлиста'
const OFFLINE_OPTION_TEXT = 'Все офлайн-проповеди'
const CLOSE_LABEL = 'Закрыть'
// The backdrop is deliberately role-less, so its test id is the only handle.
const BACKDROP_TEST_ID = 'modal-backdrop'
const CANDIDATE: PlaylistData = { artwork: null, id: 'playlist-1', sermons: [], title: 'Плейлист' }
const OFFLINE_PLAYLIST: PlaylistData = {
  artwork: null,
  description: '',
  id: 'offline-list',
  sermons: [],
  title: 'Офлайн',
}

const renderDialog = async ({
  onClose = jest.fn(),
  onPlayWithoutPlaylist = jest.fn(),
  onSelect = jest.fn(),
}: {
  onClose?: () => void
  onPlayWithoutPlaylist?: () => void
  onSelect?: (playlist: PlaylistData) => void
} = {}) =>
  renderWithProviders(
    <PlaybackChoiceDialog
      visible
      onClose={onClose}
      onSelect={onSelect}
      candidates={[CANDIDATE]}
      offlinePlaylist={OFFLINE_PLAYLIST}
      onPlayWithoutPlaylist={onPlayWithoutPlaylist}
    />,
  )

describe('<PlaybackChoiceDialog>', () => {
  test('renders the without-playlist row above the offline row and playlists', async () => {
    const { getAllByRole } = await renderDialog()

    const buttons = getAllByRole('button').filter(
      button => button.props.accessibilityLabel !== CLOSE_LABEL,
    )
    expect(buttons[0]).toHaveTextContent(WITHOUT_PLAYLIST_TEXT, { exact: false })
    expect(buttons[1]).toHaveTextContent(OFFLINE_OPTION_TEXT, { exact: false })
    expect(buttons[2]).toHaveTextContent(CANDIDATE.title, { exact: false })
  })

  test('pressing the without-playlist row plays without a playlist', async () => {
    const onPlayWithoutPlaylist = jest.fn()
    const onSelect = jest.fn()
    const { getAllByRole } = await renderDialog({ onPlayWithoutPlaylist, onSelect })

    fireEvent.press(
      getAllByRole('button').filter(button => button.props.accessibilityLabel !== CLOSE_LABEL)[0],
    )

    expect(onPlayWithoutPlaylist).toHaveBeenCalledTimes(1)
    expect(onSelect).not.toHaveBeenCalled()
  })

  test('pressing a playlist row selects that playlist', async () => {
    const onSelect = jest.fn()
    const { getAllByRole } = await renderDialog({ onSelect })

    fireEvent.press(
      getAllByRole('button').filter(button => button.props.accessibilityLabel !== CLOSE_LABEL)[2],
    )

    expect(onSelect).toHaveBeenCalledWith(CANDIDATE)
  })

  test('renders a close X that closes the dialog', async () => {
    const onClose = jest.fn()
    const { getByLabelText } = await renderDialog({ onClose })

    fireEvent.press(getByLabelText(CLOSE_LABEL))

    expect(onClose).toHaveBeenCalledTimes(1)
  })

  test('backdrop press closes without playing', async () => {
    const onClose = jest.fn()
    const onPlayWithoutPlaylist = jest.fn()
    const onSelect = jest.fn()
    const { getByTestId } = await renderDialog({ onClose, onPlayWithoutPlaylist, onSelect })

    fireEvent.press(getByTestId(BACKDROP_TEST_ID))

    expect(onClose).toHaveBeenCalledTimes(1)
    expect(onPlayWithoutPlaylist).not.toHaveBeenCalled()
    expect(onSelect).not.toHaveBeenCalled()
  })
})
