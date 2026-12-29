import { fireEvent, screen } from '@testing-library/react-native'
import { StyleSheet } from 'react-native'
import { APP_ICON_URI } from 'shared/lib/app-icon'
import { renderWithProviders } from 'shared/mocks'
import { LightTheme } from 'shared/ui/theme'
import { derivePaletteColors } from '../lib/paletteColors'
import { PlaylistPreachersSlider } from './PlaylistPreachersSlider'

const mockUseTheme = jest.fn()

jest.mock('shared/ui/theme', () => {
  const actual = jest.requireActual('shared/ui/theme')

  return { ...actual, useTheme: () => mockUseTheme() }
})

const PREACHER_NAME = 'Вовк Андрей Александрович'
const AVATAR_URI = 'https://example.com/avatar.png'
const PREACHER_ID = 'preacher-1'
const PREACHER_INITIALS = 'АА'
const PREACHER_CAPTION = 'Вовк А.А'

const PREACHERS = [
  { avatar: null, id: PREACHER_ID, name: PREACHER_NAME },
  { avatar: null, id: 'preacher-2', name: 'Иванов Иван Иванович' },
]

// Palette text picked for a light dominant cover (dark ink).
const LIGHT_COVER_TEXT = derivePaletteColors('#ffffff').text

const getArtworkStyle = (
  container: Awaited<ReturnType<typeof renderWithProviders>>['container'],
  uri: string,
) => {
  const image = container.queryAll(node => node.props?.source?.uri === uri)[0]
  if (!image) throw new Error('artwork image not found')

  let node = image.parent
  while (node) {
    const style = StyleSheet.flatten(node.props.style)
    if (style?.width != null && style?.height != null) return style
    node = node.parent
  }

  throw new Error('artwork tile not found')
}

const renderSlider = (textColor: string) =>
  renderWithProviders(
    <PlaylistPreachersSlider
      textColor={textColor}
      preachers={[{ avatar: null, id: PREACHER_ID, name: PREACHER_NAME }]}
    />,
  )

describe('<PlaylistPreachersSlider>', () => {
  beforeEach(() => {
    mockUseTheme.mockReturnValue({
      currentTheme: LightTheme,
      isLight: true,
      themeMode: 'light',
    })
  })

  test('invokes onPressPreacher with the pressed preacher id', async () => {
    const onPressPreacher = jest.fn()
    await renderWithProviders(
      <PlaylistPreachersSlider
        textColor='#ffffff'
        preachers={PREACHERS}
        onPressPreacher={onPressPreacher}
      />,
    )

    fireEvent.press(screen.getByText('Вовк А.А'))

    expect(onPressPreacher).toHaveBeenCalledWith({
      identity: { avatar: null, id: PREACHER_ID, name: PREACHER_NAME },
      preacher: PREACHER_ID,
    })
  })

  test('invokes onPressPreacher with the artist name for a preacher without an id', async () => {
    const onPressPreacher = jest.fn()
    await renderWithProviders(
      <PlaylistPreachersSlider
        textColor='#ffffff'
        onPressPreacher={onPressPreacher}
        preachers={[{ avatar: null, name: PREACHER_NAME }]}
      />,
    )

    fireEvent.press(screen.getByText('Вовк А.А'))

    expect(onPressPreacher).toHaveBeenCalledWith({ artist: PREACHER_NAME })
  })

  test('renders the preacher avatar image instead of the branded placeholder', async () => {
    const { container } = await renderWithProviders(
      <PlaylistPreachersSlider
        textColor='#ffffff'
        preachers={[{ avatar: AVATAR_URI, id: PREACHER_ID, name: PREACHER_NAME }]}
      />,
    )

    expect(container.queryAll(node => node.props?.source?.uri === AVATAR_URI)).toHaveLength(1)
    expect(container.queryAll(node => node.props?.source?.uri === APP_ICON_URI)).toHaveLength(0)
    expect(screen.queryByText(PREACHER_INITIALS)).toBeNull()
  })

  test('renders the branded placeholder round with decorative preacher initials when the preacher has no avatar', async () => {
    const { container } = await renderWithProviders(
      <PlaylistPreachersSlider
        textColor='#ffffff'
        preachers={[{ avatar: null, id: PREACHER_ID, name: PREACHER_NAME }]}
      />,
    )

    expect(container.queryAll(node => node.props?.source?.uri === APP_ICON_URI)).toHaveLength(1)
    expect(screen.getByText(PREACHER_INITIALS).props.accessible).toBe(false)

    const artworkStyle = getArtworkStyle(container, APP_ICON_URI)
    expect(artworkStyle.width).toEqual(artworkStyle.height)
    expect(artworkStyle.borderRadius).toBe(Number(artworkStyle.width) / 2)
  })

  test('keeps the slider title and captions on the cover palette color', async () => {
    await renderSlider(LIGHT_COVER_TEXT)

    expect(StyleSheet.flatten(screen.getByTestId('title').props.style).color).toBe(LIGHT_COVER_TEXT)
    expect(StyleSheet.flatten(screen.getByText(PREACHER_CAPTION).props.style).color).toBe(
      LIGHT_COVER_TEXT,
    )
  })
})
