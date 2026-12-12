import { fireEvent } from '@testing-library/react-native'
import { StyleSheet } from 'react-native'
import { type AudioPlayerData } from 'entities/sermon'
import { renderWithProviders } from 'shared/mocks/renderWithProviders'
import { getGlassFill } from 'shared/ui/glass/glass'
import { MIN_TOUCH_TARGET, PLAYER_SIZES, RADIUSES, withAlpha } from 'shared/ui/theme'
import { type createStyles } from '../ExpandablePlayer/styles'
import { PlayerFavoriteButtons } from './PlayerFavoriteButtons'

jest.mock('expo-router', () => ({
  useNavigation: () => ({ addListener: jest.fn() }),
}))

const mockIoniconsSpy = jest.fn()

jest.mock('@expo/vector-icons', () => {
  const Actual = jest.requireActual('@expo/vector-icons')

  return {
    ...Actual,
    Ionicons: (props: Record<string, unknown>) => {
      mockIoniconsSpy(props)

      return <Actual.Ionicons {...props} />
    },
  }
})

const mockToggleFavorite = jest.fn()
const mockOnAddToPlaylist = jest.fn()
const mockUseFavoriteSermon = jest.fn()

jest.mock('entities/playlist', () => ({
  useFavoriteSermon: () => mockUseFavoriteSermon(),
}))

const ADD_TO_FAVORITES_LABEL = 'Добавить в избранное'
const REMOVE_FROM_FAVORITES_LABEL = 'Убрать из избранного'
const ADD_TO_PLAYLIST_BUTTON_LABEL = 'Добавить в плейлист'
// Clearly visible translucent white, one step below the active playlist
// toggle (alpha 0.75) and far above a bare backdrop.
const FAVORITE_CIRCLE_FILL = withAlpha(getGlassFill(true), 0.5)

const MOCK_AUDIO: AudioPlayerData = {
  artist: 'Author',
  artwork: null,
  audioUrl: 'https://example.com/audio.mp3',
  id: 'sermon-1',
  title: 'Sermon',
}

const STYLES = {
  menuButton: {},
  menuIcon: {},
} as unknown as ReturnType<typeof createStyles>

const Harness = () => (
  <PlayerFavoriteButtons styles={STYLES} audio={MOCK_AUDIO} onAddToPlaylist={mockOnAddToPlaylist} />
)

describe('<PlayerFavoriteButtons>', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockUseFavoriteSermon.mockReturnValue({ isFavorite: false, toggleFavorite: mockToggleFavorite })
  })

  test('toggles favorites from the heart button', async () => {
    const { getByLabelText } = await renderWithProviders(<Harness />)

    fireEvent.press(getByLabelText(ADD_TO_FAVORITES_LABEL))

    expect(mockToggleFavorite).toHaveBeenCalledTimes(1)
  })

  test('shows the remove label when the sermon is already a favorite', async () => {
    mockUseFavoriteSermon.mockReturnValue({ isFavorite: true, toggleFavorite: mockToggleFavorite })

    const { getByLabelText } = await renderWithProviders(<Harness />)

    expect(getByLabelText(REMOVE_FROM_FAVORITES_LABEL)).toBeTruthy()
  })

  test('adds the current sermon to a playlist from the plus button', async () => {
    const { getByLabelText } = await renderWithProviders(<Harness />)

    fireEvent.press(getByLabelText(ADD_TO_PLAYLIST_BUTTON_LABEL))

    expect(mockOnAddToPlaylist).toHaveBeenCalledWith(MOCK_AUDIO)
  })

  test('puts both buttons on the same translucent circle that keeps the 48dp target', async () => {
    const { getByLabelText } = await renderWithProviders(<Harness />)

    for (const label of [ADD_TO_FAVORITES_LABEL, ADD_TO_PLAYLIST_BUTTON_LABEL]) {
      const style = StyleSheet.flatten(getByLabelText(label).props.style)

      expect(style.backgroundColor).toBe(FAVORITE_CIRCLE_FILL)
      expect(style.borderRadius).toBe(RADIUSES.round)
      expect(style.width).toBe(MIN_TOUCH_TARGET)
      expect(style.height).toBe(MIN_TOUCH_TARGET)
    }
  })

  test('renders both glyphs at the uniform secondary player icon size', async () => {
    await renderWithProviders(<Harness />)

    expect(mockIoniconsSpy).toHaveBeenCalledTimes(2)
    expect(mockIoniconsSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        style: expect.arrayContaining([
          expect.objectContaining({ fontSize: PLAYER_SIZES.fullscreenSecondaryIconSize }),
        ]),
      }),
    )
  })
})
