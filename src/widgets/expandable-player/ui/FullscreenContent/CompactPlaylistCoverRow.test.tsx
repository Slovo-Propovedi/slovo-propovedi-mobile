import { type StyleProp, StyleSheet, type ViewStyle } from 'react-native'
import { type PlaylistData } from 'entities/playlist'
import { type AudioPlayerData } from 'entities/sermon'
import { renderWithProviders } from 'shared/mocks/renderWithProviders'
import { LightTheme, RADIUSES } from 'shared/ui/theme'
import { createStyles } from '../ExpandablePlayer/styles'
import { CompactPlaylistCoverRow } from './CompactPlaylistCoverRow'

jest.mock('expo-router', () => ({
  useNavigation: () => ({ addListener: jest.fn() }),
}))

const mockUseFavoriteSermon = jest.fn()

jest.mock('entities/playlist', () => ({
  useFavoriteSermon: () => mockUseFavoriteSermon(),
}))

jest.mock('./PlayerMenuAnchor', () => {
  const { Text } = jest.requireActual('react-native')

  return {
    PlayerMenuAnchor: ({ onboardingTargetId }: { onboardingTargetId?: string }) => (
      <Text>{`menu-anchor:${onboardingTargetId}`}</Text>
    ),
  }
})

const mockCoverProps: Array<{ style?: StyleProp<ViewStyle> }> = []

jest.mock('shared/ui', () => {
  const { Text, View } = jest.requireActual('react-native')

  return {
    CoverImage: (props: { style?: StyleProp<ViewStyle> }) => {
      mockCoverProps.push(props)

      return <View testID='compact-cover' />
    },
    MovingText: ({ text }: { text: string }) => <Text>{text}</Text>,
  }
})

const AUDIO: AudioPlayerData = {
  artist: 'Автор',
  artwork: null,
  audioUrl: 'https://example.com/audio.mp3',
  id: 'sermon-1',
  title: 'Тестовая проповедь',
}

const PLAYLIST: PlaylistData = {
  artwork: null,
  id: 'playlist-1',
  sermons: [],
  title: 'Плейлист',
}

const STYLES = createStyles(LightTheme)

const renderRow = () =>
  renderWithProviders(
    <CompactPlaylistCoverRow
      audio={AUDIO}
      blurhash={null}
      styles={STYLES}
      isCached={false}
      showMenu={false}
      playlist={PLAYLIST}
      visualState='cloud'
      setShowMenu={jest.fn()}
      onShowDetails={jest.fn()}
      onToggleCache={jest.fn()}
      onAddToPlaylist={jest.fn()}
      onOpenSoundSettings={jest.fn()}
    />,
  )

describe('<CompactPlaylistCoverRow>', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockCoverProps.length = 0
    mockUseFavoriteSermon.mockReturnValue({ isFavorite: false, toggleFavorite: jest.fn() })
  })

  test('renders a small square cover with the slider corners', async () => {
    await renderRow()

    const style = StyleSheet.flatten(mockCoverProps.at(-1)?.style)

    expect(style).toMatchObject({ borderRadius: RADIUSES.slider, height: 64, width: 64 })
  })

  test('renders the sermon title and the playlist-context subtitle', async () => {
    const { getByText } = await renderRow()

    expect(getByText(AUDIO.title)).toBeTruthy()
    expect(getByText(PLAYLIST.title)).toBeTruthy()
  })

  test('renders the favorite and add-to-playlist buttons', async () => {
    const { getByLabelText } = await renderRow()

    expect(getByLabelText('Добавить в избранное')).toBeTruthy()
    expect(getByLabelText('Добавить в плейлист')).toBeTruthy()
  })

  test('renders the song-menu anchor under the fullscreen menu target', async () => {
    const { getByText } = await renderRow()

    expect(getByText('menu-anchor:player-fullscreen.menu')).toBeTruthy()
  })
})
