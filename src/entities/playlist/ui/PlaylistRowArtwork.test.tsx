import { screen } from '@testing-library/react-native'
import { Text as MockText } from 'react-native'
import { renderWithProviders } from 'shared/mocks'
import { LightTheme } from 'shared/ui/theme'
import { type PlaylistData } from '../lib/playlistDataSchema'
import { FAVORITES_PLAYLIST } from '../localPlaylists'
import { PlaylistRowArtwork } from './PlaylistRowArtwork'

const mockIconSpy = jest.fn()

jest.mock('@expo/vector-icons', () => ({
  Ionicons: (props: { name: string }) => {
    mockIconSpy(props)
    return <MockText>{props.name}</MockText>
  },
}))

const HEART_ICON = 'heart'
const COVER_TEST_ID = 'playlist-row-artwork'
const SERVER_PLAYLIST_ID = '11111111-1111-4111-8111-111111111111'
const ARTWORK_URL = 'https://cdn.example.com/cover.jpg'

const playlist = (overrides: Partial<PlaylistData>): PlaylistData => ({
  artwork: null,
  id: 'local-1',
  sermons: [],
  title: 'Мой плейлист',
  ...overrides,
})

describe('<PlaylistRowArtwork>', () => {
  beforeEach(() => {
    mockIconSpy.mockClear()
  })

  test('renders the heart tile for favorites', async () => {
    await renderWithProviders(
      <PlaylistRowArtwork size={50} playlist={playlist(FAVORITES_PLAYLIST)} />,
    )

    expect(screen.getByText(HEART_ICON)).toBeTruthy()
    expect(mockIconSpy).toHaveBeenCalledWith(
      expect.objectContaining({ color: LightTheme.primary, name: HEART_ICON }),
    )
  })

  test('renders the letter avatar for a local playlist', async () => {
    await renderWithProviders(
      <PlaylistRowArtwork size={50} playlist={playlist({ id: 'local-1', title: 'Мой' })} />,
    )

    expect(screen.getByText('М')).toBeTruthy()
    expect(screen.queryByTestId(COVER_TEST_ID)).toBeNull()
  })

  test('renders the cover image for a server playlist', async () => {
    await renderWithProviders(
      <PlaylistRowArtwork size={50} playlist={playlist({ id: SERVER_PLAYLIST_ID })} />,
    )

    expect(screen.getByTestId(COVER_TEST_ID)).toBeTruthy()
  })

  test('renders the playlist artwork in the server cover', async () => {
    await renderWithProviders(
      <PlaylistRowArtwork
        size={50}
        playlist={playlist({ artwork: ARTWORK_URL, id: SERVER_PLAYLIST_ID })}
      />,
    )

    expect(screen.getByTestId(COVER_TEST_ID).props.source).toEqual({ uri: ARTWORK_URL })
  })
})
