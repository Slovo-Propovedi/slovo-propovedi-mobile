import { fireEvent, screen } from '@testing-library/react-native'
import { type ReactElement } from 'react'
import { Text, View } from 'react-native'
import { renderWithProviders } from 'shared/mocks'
import { type PlaylistData } from '../lib/playlistDataSchema'
import { SermonPlaylistPicker } from './SermonPlaylistPicker'

const TITLE = 'Выберите плейлист'
const WITHOUT_PLAYLIST_TEXT = 'Слушать без плейлиста'
const WRAPPER_MARKER = 'wrapped-dialog'
const PLAYLIST: PlaylistData = { artwork: null, id: 'playlist-1', sermons: [], title: 'Плейлист' }

const renderPicker = async ({
  containerWrapper,
  onSelectWithoutPlaylist = jest.fn(),
}: {
  containerWrapper?: (dialog: ReactElement) => ReactElement
  onSelectWithoutPlaylist?: () => void
} = {}) =>
  renderWithProviders(
    <SermonPlaylistPicker
      visible
      onClose={jest.fn()}
      onSelect={jest.fn()}
      playlists={[PLAYLIST]}
      containerWrapper={containerWrapper}
      onSelectWithoutPlaylist={onSelectWithoutPlaylist}
    />,
  )

describe('<SermonPlaylistPicker>', () => {
  test('renders the dialog bare without a wrapper', async () => {
    await renderPicker()

    expect(screen.getByText(TITLE)).toBeTruthy()
    expect(screen.getByText(PLAYLIST.title)).toBeTruthy()
  })

  test('renders the without-playlist row above the playlists', async () => {
    const { getAllByRole } = await renderPicker()

    const buttons = getAllByRole('button')
    expect(buttons[0]).toHaveTextContent(WITHOUT_PLAYLIST_TEXT, { exact: false })
    expect(buttons[1]).toHaveTextContent(PLAYLIST.title, { exact: false })
  })

  test('pressing the without-playlist row calls its handler', async () => {
    const onSelectWithoutPlaylist = jest.fn()
    const { getAllByRole } = await renderPicker({ onSelectWithoutPlaylist })

    fireEvent.press(getAllByRole('button')[0])

    expect(onSelectWithoutPlaylist).toHaveBeenCalledTimes(1)
  })

  test('wraps the dialog with the page-owned container wrapper', async () => {
    const containerWrapper = jest.fn((dialog: ReactElement) => (
      <View>
        <Text>{WRAPPER_MARKER}</Text>
        {dialog}
      </View>
    ))

    await renderPicker({ containerWrapper })

    expect(containerWrapper).toHaveBeenCalledTimes(1)
    expect(screen.getByText(WRAPPER_MARKER)).toBeTruthy()
    expect(screen.getByText(TITLE)).toBeTruthy()
  })
})
