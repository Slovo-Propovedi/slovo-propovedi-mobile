import { StyleSheet } from 'react-native'
import { APP_ICON_URI } from '../lib/app-icon'
import { renderWithProviders } from '../mocks'
import { AvatarArtwork } from './AvatarArtwork'
import { AVATAR_CONTENT_SIZE_RATIO } from './PlaylistLetterAvatar'
import { COLORS } from './theme/colors'
import { LightTheme } from './theme/constants'
import { withAlpha } from './theme/withAlpha'

const mockUseTheme = jest.fn()

jest.mock('./theme/ThemeContext/useTheme', () => ({
  useTheme: () => mockUseTheme(),
}))

const AVATAR_URI = 'https://example.com/avatar.png'
const AVATAR_SIZE = 80
const BLUR_INTENSITY = 50
const BLUR_METHOD = 'dimezisBlurViewSdk31Plus'
const INITIALS = 'АА'
const LIGHT_SCRIM_COLOR = withAlpha(COLORS.white, 0.6)

const getFlattenedStyle = (node: { props?: { style?: unknown } } | undefined) =>
  StyleSheet.flatten(node?.props?.style as never)

describe('<AvatarArtwork>', () => {
  beforeEach(() => {
    mockUseTheme.mockReturnValue({
      currentTheme: LightTheme,
      isLight: true,
      themeMode: 'light',
    })
  })

  test('renders the branded artwork blurred like the playlist cards', async () => {
    const { container } = await renderWithProviders(<AvatarArtwork uri={null} size={AVATAR_SIZE} />)

    expect(container.queryAll(node => node.props?.source?.uri === APP_ICON_URI)).toHaveLength(1)
    const blur = container.queryAll(node => node.props?.intensity === BLUR_INTENSITY)[0]
    expect(blur).toBeTruthy()
    expect(blur.props.blurMethod).toBe(BLUR_METHOD)
    expect(blur.props.tint).toBe('light')
    expect(blur.props.blurTarget).toBeDefined()
  })

  test('lays the theme scrim over the blurred artwork', async () => {
    const { container } = await renderWithProviders(<AvatarArtwork uri={null} size={AVATAR_SIZE} />)

    const scrim = container.queryAll(
      node => getFlattenedStyle(node)?.backgroundColor === LIGHT_SCRIM_COLOR,
    )
    expect(scrim).toHaveLength(1)
  })

  test('renders the decorative initials over the blurred artwork hidden from accessibility', async () => {
    const { getByText } = await renderWithProviders(
      <AvatarArtwork uri={null} label={INITIALS} size={AVATAR_SIZE} />,
    )

    const label = getByText(INITIALS)
    const style = getFlattenedStyle(label)
    expect(label.props.accessible).toBe(false)
    expect(style?.color).toBe(LightTheme.text)
    expect(style?.fontSize).toBe(AVATAR_SIZE * AVATAR_CONTENT_SIZE_RATIO)
  })

  test('applies the size and shape to the branded tile', async () => {
    const { container } = await renderWithProviders(
      <AvatarArtwork uri={null} size={AVATAR_SIZE} borderRadius={AVATAR_SIZE / 2} />,
    )

    const tile = container.queryAll(node => {
      const style = getFlattenedStyle(node)

      return (
        style?.width === AVATAR_SIZE &&
        style?.height === AVATAR_SIZE &&
        style?.borderRadius === AVATAR_SIZE / 2
      )
    })[0]
    expect(tile).toBeTruthy()
    expect(getFlattenedStyle(tile)?.overflow).toBe('hidden')
  })

  test('renders the real avatar unblurred without the branded backdrop', async () => {
    const { container, queryByText } = await renderWithProviders(
      <AvatarArtwork uri={AVATAR_URI} size={AVATAR_SIZE} />,
    )

    expect(container.queryAll(node => node.props?.source?.uri === AVATAR_URI)).toHaveLength(1)
    expect(container.queryAll(node => node.props?.source?.uri === APP_ICON_URI)).toHaveLength(0)
    expect(container.queryAll(node => node.props?.intensity === BLUR_INTENSITY)).toHaveLength(0)
    expect(queryByText(INITIALS)).toBeNull()
  })
})
