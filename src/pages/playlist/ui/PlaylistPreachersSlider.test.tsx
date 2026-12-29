import { fireEvent, screen } from '@testing-library/react-native'
import { StyleSheet } from 'react-native'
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

// Palette text picked for a light dominant cover (dark ink) and for a dark one (white ink).
const LIGHT_COVER_TEXT = derivePaletteColors('#ffffff').text
const DARK_COVER_TEXT = derivePaletteColors('#000000').text

const renderSlider = (textColor: string) =>
  renderWithProviders(
    <PlaylistPreachersSlider
      textColor={textColor}
      preachers={[{ avatar: null, id: PREACHER_ID, name: PREACHER_NAME }]}
    />,
  )

const getInitialsColor = () => {
  const initials = screen.getByText(PREACHER_INITIALS)

  return StyleSheet.flatten(initials.props.style).color
}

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

  test('renders the preacher avatar image instead of the initials tile', async () => {
    const { container } = await renderWithProviders(
      <PlaylistPreachersSlider
        textColor='#ffffff'
        preachers={[{ avatar: AVATAR_URI, id: PREACHER_ID, name: PREACHER_NAME }]}
      />,
    )

    expect(container.queryAll(node => node.props?.source?.uri === AVATAR_URI)).toHaveLength(1)
    expect(screen.queryByText('АА')).toBeNull()
  })

  test('falls back to initials when the preacher has no avatar', async () => {
    await renderWithProviders(
      <PlaylistPreachersSlider
        textColor='#ffffff'
        preachers={[{ avatar: null, id: PREACHER_ID, name: PREACHER_NAME }]}
      />,
    )

    expect(screen.getByText('АА')).toBeTruthy()
  })

  test('keeps initials white on the brown tile when the cover palette is light', async () => {
    await renderSlider(LIGHT_COVER_TEXT)

    expect(getInitialsColor()).toBe(DARK_COVER_TEXT)
  })

  test('renders dark initials when the initials tile itself is light', async () => {
    mockUseTheme.mockReturnValue({
      currentTheme: { ...LightTheme, primary: '#ffffff' },
      isLight: true,
      themeMode: 'light',
    })
    await renderSlider(DARK_COVER_TEXT)

    expect(getInitialsColor()).toBe(LIGHT_COVER_TEXT)
  })

  test('keeps initials white on the brown tile when the cover palette is dark', async () => {
    await renderSlider(DARK_COVER_TEXT)

    expect(getInitialsColor()).toBe(DARK_COVER_TEXT)
  })

  test('keeps the slider title and captions on the cover palette color', async () => {
    await renderSlider(LIGHT_COVER_TEXT)

    expect(StyleSheet.flatten(screen.getByTestId('title').props.style).color).toBe(LIGHT_COVER_TEXT)
    expect(StyleSheet.flatten(screen.getByText(PREACHER_CAPTION).props.style).color).toBe(
      LIGHT_COVER_TEXT,
    )
  })
})
