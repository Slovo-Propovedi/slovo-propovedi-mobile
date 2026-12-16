import { fireEvent, screen } from '@testing-library/react-native'
import { StyleSheet } from 'react-native'
import { type AudioPlayerData } from 'entities/sermon'
import { renderWithProviders } from 'shared/mocks/renderWithProviders'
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
// toggle's chip (PLAYER_CHIP.activeAlpha = 0.5) and far above a bare backdrop.
const FAVORITE_CIRCLE_FILL = withAlpha('#ffffff', 0.25)
// The visible circle barely wraps the 25 glyph (3dp pad per side); the button
// itself keeps the 48dp touch target around it.
const FAVORITE_CIRCLE_SIZE = 31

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

// Every rendered Ionicons gets its own flattened style, so the glyph tests can
// pin ALL calls instead of letting one matching call stand in for both.
const flattenedGlyphStyles = () =>
  mockIoniconsSpy.mock.calls.map(call => StyleSheet.flatten(call[0].style))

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

  test('threads native focus targets to the two cluster buttons', async () => {
    const favoriteRef = jest.fn()
    const addRef = jest.fn()
    await renderWithProviders(
      <PlayerFavoriteButtons
        styles={STYLES}
        audio={MOCK_AUDIO}
        focus={{
          addToPlaylist: { nextFocusDown: 3, ref: addRef },
          favorite: { nextFocusDown: 3, ref: favoriteRef },
        }}
      />,
    )

    expect(favoriteRef).toHaveBeenCalled()
    expect(addRef).toHaveBeenCalled()
    expect(screen.getByLabelText(ADD_TO_FAVORITES_LABEL).props.nextFocusDown).toBe(3)
    expect(screen.getByLabelText(ADD_TO_PLAYLIST_BUTTON_LABEL).props.nextFocusDown).toBe(3)
  })

  test('pulls the visible circle centres to a 45dp pitch (14dp ink gap)', async () => {
    const { getByLabelText } = await renderWithProviders(<Harness />)

    const boxStyles = [ADD_TO_FAVORITES_LABEL, ADD_TO_PLAYLIST_BUTTON_LABEL].map(label =>
      StyleSheet.flatten(getByLabelText(label).props.style),
    )

    for (const style of boxStyles) expect(style.marginHorizontal).toBe(-1.5)

    // Box centres follow 48 + 2*margin; the 31dp chips are centred inside them.
    const centrePitch = MIN_TOUCH_TARGET + 2 * -1.5
    expect(centrePitch).toBe(45)
    expect(centrePitch - FAVORITE_CIRCLE_SIZE).toBe(14)
  })

  test('keeps both circles independently tappable', async () => {
    // RNTL presses target the element directly (no hit-testing), so this pins
    // the handler wiring at each circle's own button; the 3dp overlap strip
    // between the touch boxes is a documented visual trade-off.
    const { getByLabelText } = await renderWithProviders(<Harness />)

    await fireEvent.press(getByLabelText(ADD_TO_FAVORITES_LABEL))
    await fireEvent.press(getByLabelText(ADD_TO_PLAYLIST_BUTTON_LABEL))

    expect(mockToggleFavorite).toHaveBeenCalledTimes(1)
    expect(mockOnAddToPlaylist).toHaveBeenCalledTimes(1)
  })

  test('keeps the 48dp touch target around a compact visible circle', async () => {
    const { getByLabelText } = await renderWithProviders(<Harness />)
    const chips =
      screen.root?.queryAll(
        node => StyleSheet.flatten(node.props.style)?.width === FAVORITE_CIRCLE_SIZE,
      ) ?? []

    expect(chips).toHaveLength(2)
    for (const chip of chips) {
      const style = StyleSheet.flatten(chip.props.style)

      expect(style.backgroundColor).toBe(FAVORITE_CIRCLE_FILL)
      expect(style.borderRadius).toBe(RADIUSES.round)
      expect(style.width).toBe(FAVORITE_CIRCLE_SIZE)
      expect(style.height).toBe(FAVORITE_CIRCLE_SIZE)
    }

    for (const label of [ADD_TO_FAVORITES_LABEL, ADD_TO_PLAYLIST_BUTTON_LABEL]) {
      const style = StyleSheet.flatten(getByLabelText(label).props.style)

      // The pressable itself stays a 48dp target with no painted circle.
      expect(style.minWidth).toBe(MIN_TOUCH_TARGET)
      expect(style.minHeight).toBe(MIN_TOUCH_TARGET)
      expect(style.backgroundColor).toBeUndefined()
    }
  })

  test('renders both glyphs at the uniform secondary player icon size', async () => {
    await renderWithProviders(<Harness />)

    expect(mockIoniconsSpy).toHaveBeenCalledTimes(2)
    for (const style of flattenedGlyphStyles())
      expect(style).toEqual(
        expect.objectContaining({ fontSize: PLAYER_SIZES.fullscreenSecondaryIconSize }),
      )
  })

  test('nudges both glyphs down 1dp for optical centering', async () => {
    await renderWithProviders(<Harness />)

    expect(mockIoniconsSpy).toHaveBeenCalledTimes(2)
    for (const style of flattenedGlyphStyles())
      expect(style).toEqual(expect.objectContaining({ marginTop: 1 }))
  })
})
