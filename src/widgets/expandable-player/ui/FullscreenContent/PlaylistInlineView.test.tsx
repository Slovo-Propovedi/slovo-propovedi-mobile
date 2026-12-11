import { fireEvent } from '@testing-library/react-native'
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

// The real repeat toggle pulls the player entity graph (expo-audio) through the
// repeat action; the mode-row contract only needs a labeled trigger.
jest.mock('entities/player', () => {
  const { Pressable, Text: MockText } = jest.requireActual('react-native')

  return {
    PlayerRepeatToggle: () => (
      <Pressable accessibilityLabel='Повтор: выключен'>
        <MockText>repeat</MockText>
      </Pressable>
    ),
  }
})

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

const ViewHarness = ({ onClosePlaylist }: { onClosePlaylist: () => void }) => {
  const scrollY = useSharedValue(0)

  return (
    <PlaylistInlineView
      audio={AUDIO}
      insets={INSETS}
      styles={STYLES}
      isCached={false}
      showMenu={false}
      scrollY={scrollY}
      playlist={PLAYLIST}
      visualState='cloud'
      setShowMenu={jest.fn()}
      onShowDetails={jest.fn()}
      onToggleCache={jest.fn()}
      onAddToPlaylist={jest.fn()}
      onOpenSoundSettings={jest.fn()}
      playlistMenuComponent={MenuStub}
      onClosePlaylist={onClosePlaylist}
    />
  )
}

const renderView = (onClosePlaylist = jest.fn()) =>
  renderWithProviders(<ViewHarness onClosePlaylist={onClosePlaylist} />)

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

  test('renders the mode row with the repeat toggle and the back-to-cover switch', async () => {
    const { getByLabelText, getByText } = await renderView()

    expect(getByText('compact-cover-row')).toBeTruthy()
    expect(getByLabelText('Повтор: выключен')).toBeTruthy()
    expect(getByLabelText('Показать обложку')).toBeTruthy()
  })

  test('the mode row has no dots menu anchor', async () => {
    const { queryByText } = await renderView()

    expect(queryByText('menu-anchor:player-fullscreen.menu')).toBeNull()
  })

  test('the playlist toggle closes the list back to the cover', async () => {
    const onClosePlaylist = jest.fn()
    const { getByLabelText } = await renderView(onClosePlaylist)

    fireEvent.press(getByLabelText('Показать обложку'))

    expect(onClosePlaylist).toHaveBeenCalledTimes(1)
  })
})
