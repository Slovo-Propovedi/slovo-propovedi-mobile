import { StyleSheet } from 'react-native'
import { type PlaylistData } from 'entities/playlist'
import { renderWithProviders } from 'shared/mocks/renderWithProviders'
import { LightTheme } from 'shared/ui/theme'
import { ThemeContext } from 'shared/ui/theme/ThemeContext/themeContext'
import { PlaylistInlineHeader } from './PlaylistInlineHeader'

const PLAYLIST: PlaylistData = {
  artwork: null,
  id: 'playlist-1',
  sermons: [],
  title: 'Плейлист',
}

const CONTINUATION_TITLE = 'Продолжение'
const CONTINUATION_SUBTITLE = `Из: ${PLAYLIST.title}`

const LIGHT_THEME_VALUE = {
  currentTheme: LightTheme,
  isLight: true,
  themeMode: 'light',
} as const

const renderHeader = () =>
  renderWithProviders(
    <ThemeContext.Provider value={LIGHT_THEME_VALUE}>
      <PlaylistInlineHeader playlist={PLAYLIST} />
    </ThemeContext.Provider>,
  )

describe('<PlaylistInlineHeader>', () => {
  test('shows the continuation title above the playlist-context subtitle', async () => {
    const { getByText } = await renderHeader()

    const title = getByText(CONTINUATION_TITLE)
    const subtitle = getByText(CONTINUATION_SUBTITLE)

    expect(title).toBeTruthy()
    expect(subtitle).toBeTruthy()
    // The subtitle sits below the title in the same header block.
    expect(subtitle.parent).toBe(title.parent)
  })

  test('styles the bold title with the primary text token and the subtitle muted', async () => {
    const { getByText } = await renderHeader()

    const titleStyle = StyleSheet.flatten(getByText(CONTINUATION_TITLE).props.style)
    const subtitleStyle = StyleSheet.flatten(getByText(CONTINUATION_SUBTITLE).props.style)

    expect(titleStyle).toMatchObject({ color: LightTheme.text, fontWeight: 'bold' })
    expect(subtitleStyle).toMatchObject({ color: LightTheme.textMuted })
  })

  test('keeps both lines single-line with tail ellipsis', async () => {
    const { getByText } = await renderHeader()

    expect(getByText(CONTINUATION_TITLE).props.numberOfLines).toBe(1)
    expect(getByText(CONTINUATION_SUBTITLE).props.numberOfLines).toBe(1)
    expect(getByText(CONTINUATION_TITLE).props.ellipsizeMode).toBe('tail')
    expect(getByText(CONTINUATION_SUBTITLE).props.ellipsizeMode).toBe('tail')
  })

  test('marks the title as a screen-reader header', async () => {
    const { getByText } = await renderHeader()

    expect(getByText(CONTINUATION_TITLE).props.accessibilityRole).toBe('header')
  })

  test('renders no playlist menu trigger', async () => {
    const { queryByRole } = await renderHeader()

    expect(queryByRole('button')).toBeNull()
  })
})
