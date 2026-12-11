import { type StyleProp, StyleSheet, type ViewStyle } from 'react-native'
import { type PlaylistData } from 'entities/playlist'
import { type AudioPlayerData } from 'entities/sermon'
import { renderWithProviders } from 'shared/mocks/renderWithProviders'
import { COLORS, LightTheme, PLAYER_SUBTITLE_ALPHA, RADIUSES, withAlpha } from 'shared/ui/theme'
import { createStyles } from '../ExpandablePlayer/styles'
import { CompactPlaylistCoverRow } from './CompactPlaylistCoverRow'

jest.mock('expo-router', () => ({
  useNavigation: () => ({ addListener: jest.fn() }),
}))

const mockUseFavoriteSermon = jest.fn()

jest.mock('entities/playlist', () => ({
  useFavoriteSermon: () => mockUseFavoriteSermon(),
}))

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

const renderRow = (isMorphing = false) =>
  renderWithProviders(
    <CompactPlaylistCoverRow
      audio={AUDIO}
      blurhash={null}
      styles={STYLES}
      playlist={PLAYLIST}
      isMorphing={isMorphing}
      onAddToPlaylist={jest.fn()}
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

  test('paints the compact subtitle translucent white instead of the muted gray', async () => {
    const { getByText } = await renderRow()

    expect(StyleSheet.flatten(getByText(PLAYLIST.title).props.style)?.color).toBe(
      withAlpha(COLORS.white, PLAYER_SUBTITLE_ALPHA),
    )
  })

  test('renders the favorite and add-to-playlist buttons', async () => {
    const { getByLabelText } = await renderRow()

    expect(getByLabelText('Добавить в избранное')).toBeTruthy()
    expect(getByLabelText('Добавить в плейлист')).toBeTruthy()
  })

  test('keeps the song-menu anchor out of the compact row (it lives in the actions row)', async () => {
    const { queryByLabelText } = await renderRow()

    expect(queryByLabelText('Меню плеера')).toBeNull()
  })

  test('hands the artwork to the shared morph layer while the transition is in flight', async () => {
    const { getByText } = await renderRow(true)

    expect(mockCoverProps).toHaveLength(0)
    expect(getByText(AUDIO.title)).toBeTruthy()
  })
})
