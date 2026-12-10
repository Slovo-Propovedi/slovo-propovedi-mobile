import { createCtx } from '@reatom/framework'
import { screen } from '@testing-library/react-native'
import { Text as MockText } from 'react-native'
import { renderWithProviders } from 'shared/mocks'
import { LightTheme } from 'shared/ui/theme'
import { type PlaylistData } from '../lib/playlistDataSchema'
import { FAVORITES_PLAYLIST, type LocalPlaylistData } from '../localPlaylists'
import { myPlaylistsAtom } from '../model'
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
const LOCAL_PLAYLIST_UUID = '22222222-2222-4222-8222-222222222222'
const ARTWORK_URL = 'https://cdn.example.com/cover.jpg'
const LOCAL_TITLE = 'Мой'

const playlist = (overrides: Partial<PlaylistData>): PlaylistData => ({
  artwork: null,
  id: 'local-1',
  sermons: [],
  title: LOCAL_TITLE,
  ...overrides,
})

const localPlaylist = (id: string, title = LOCAL_TITLE): LocalPlaylistData => ({
  id,
  sermonIds: [],
  sermons: [],
  title,
})

const renderArtwork = async (
  target: PlaylistData,
  playlists: LocalPlaylistData[] = [FAVORITES_PLAYLIST],
) => {
  const ctx = createCtx()
  myPlaylistsAtom(ctx, playlists)
  return renderWithProviders(<PlaylistRowArtwork size={50} playlist={target} />, { ctx })
}

describe('<PlaylistRowArtwork>', () => {
  beforeEach(() => {
    mockIconSpy.mockClear()
  })

  test('renders the heart tile for favorites', async () => {
    await renderArtwork(playlist(FAVORITES_PLAYLIST))

    expect(screen.getByText(HEART_ICON)).toBeTruthy()
    expect(mockIconSpy).toHaveBeenCalledWith(
      expect.objectContaining({ color: LightTheme.primary, name: HEART_ICON }),
    )
  })

  test('renders the letter avatar for a local playlist with a flat id', async () => {
    const local = localPlaylist('local-1')

    await renderArtwork(playlist(local), [FAVORITES_PLAYLIST, local])

    expect(screen.getByText('М')).toBeTruthy()
    expect(screen.queryByTestId(COVER_TEST_ID)).toBeNull()
  })

  test('renders the letter avatar for a locally created playlist with a UUID id', async () => {
    const local = localPlaylist(LOCAL_PLAYLIST_UUID)

    await renderArtwork(playlist(local), [FAVORITES_PLAYLIST, local])

    expect(screen.getByText('М')).toBeTruthy()
    expect(screen.queryByTestId(COVER_TEST_ID)).toBeNull()
  })

  test('renders the cover image for a server playlist', async () => {
    await renderArtwork(playlist({ id: SERVER_PLAYLIST_ID }))

    expect(screen.getByTestId(COVER_TEST_ID)).toBeTruthy()
  })

  test('renders the playlist artwork in the server cover', async () => {
    await renderArtwork(playlist({ artwork: ARTWORK_URL, id: SERVER_PLAYLIST_ID }))

    expect(screen.getByTestId(COVER_TEST_ID).props.source).toEqual({ uri: ARTWORK_URL })
  })
})
