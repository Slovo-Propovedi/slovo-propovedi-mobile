import { Text } from 'react-native'
import { useSharedValue } from 'react-native-reanimated'
import { type PlaylistData } from 'entities/playlist'
import { type AudioPlayerData, type SermonData } from 'entities/sermon'
import { renderWithProviders } from 'shared/mocks/renderWithProviders'
import { LightTheme } from 'shared/ui/theme'
import { createStyles } from '../ExpandablePlayer/styles'
import { PlaylistInlineView } from './PlaylistInlineView'

jest.mock('expo-router', () => ({
  useNavigation: () => ({ addListener: jest.fn() }),
}))

jest.mock('./CompactPlaylistCoverRow', () => {
  const { Text: MockText } = jest.requireActual('react-native')

  return { CompactPlaylistCoverRow: () => <MockText>compact-cover-row</MockText> }
})

jest.mock('./PlaylistInlineList', () => {
  const { Text: MockText } = jest.requireActual('react-native')

  return {
    PlaylistInlineList: ({ playlist }: { playlist: PlaylistData }) => (
      <MockText>{`inline-list:${playlist.title}`}</MockText>
    ),
  }
})

const AUDIO: AudioPlayerData = {
  artist: 'Автор',
  artwork: null,
  audioUrl: 'https://example.com/audio.mp3',
  id: 'sermon-1',
  title: 'Тестовая проповедь',
}

const SERMONS: SermonData[] = [AUDIO]

const PLAYLIST: PlaylistData = {
  artwork: null,
  id: 'playlist-1',
  sermons: SERMONS,
  title: 'Плейлист',
}

const INSETS = { left: 0, right: 0, top: 0 }
const STYLES = createStyles(LightTheme)

const MenuStub = ({ playlist }: { playlist: PlaylistData }) => (
  <Text>{`menu-stub ${playlist.title}`}</Text>
)

const ViewHarness = () => {
  const scrollY = useSharedValue(0)

  return (
    <PlaylistInlineView
      audio={AUDIO}
      insets={INSETS}
      styles={STYLES}
      scrollY={scrollY}
      playlist={PLAYLIST}
      onAddToPlaylist={jest.fn()}
      playlistMenuComponent={MenuStub}
    />
  )
}

const renderView = () => renderWithProviders(<ViewHarness />)

describe('<PlaylistInlineView>', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  test('renders the compact cover row, the playlist header and the inline list', async () => {
    const { getByText } = await renderView()

    expect(getByText('compact-cover-row')).toBeTruthy()
    expect(getByText(PLAYLIST.title)).toBeTruthy()
    expect(getByText('menu-stub Плейлист')).toBeTruthy()
    expect(getByText('inline-list:Плейлист')).toBeTruthy()
  })

  test('has no transport controls of its own (the pinned bottom block owns them)', async () => {
    const { queryByLabelText } = await renderView()

    expect(queryByLabelText('Повтор: выключен')).toBeNull()
    expect(queryByLabelText('Показать обложку')).toBeNull()
  })
})
