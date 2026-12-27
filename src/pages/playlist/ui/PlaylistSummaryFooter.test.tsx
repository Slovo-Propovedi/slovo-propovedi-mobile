import { fireEvent, screen } from '@testing-library/react-native'
import { type ReactNode } from 'react'
import { StyleSheet } from 'react-native'
import { type SharedValue } from 'react-native-reanimated'
import { type SermonData } from 'entities/sermon'
import { renderWithProviders } from 'shared/mocks'
import { DarkTheme, LightTheme, type ThemeColors } from 'shared/ui/theme'
import { ThemeContext } from 'shared/ui/theme/ThemeContext/themeContext'
import { PlaylistSummaryFooter } from './PlaylistSummaryFooter'

const PREACHERS_TITLE = 'Проповедники в этом плейлисте'
const PREACHER_ARTIST = 'Вовк Андрей Александрович'
const PREACHER_SHORT_NAME = 'Вовк А.А'

const shared = (value: number) => ({ value }) as unknown as SharedValue<number>

const buildSermon = (overrides: Partial<SermonData> = {}): SermonData => ({
  artist: 'Проповедник',
  artwork: null,
  id: 'sermon-1',
  title: 'Проповедь',
  ...overrides,
})

const themedWrapperFor =
  (theme: ThemeColors, isLight: boolean) =>
  ({ children }: { children?: ReactNode }) => (
    <ThemeContext.Provider
      value={{ currentTheme: theme, isLight, themeMode: isLight ? 'light' : 'dark' }}
    >
      {children}
    </ThemeContext.Provider>
  )

const renderFooter = async ({
  isDark = false,
  onPressPreacher,
  onPressPreachersTitle,
  reserveHeight = 158,
  sermons,
}: {
  isDark?: boolean
  onPressPreacher?: (artist: string) => void
  onPressPreachersTitle?: () => void
  reserveHeight?: number
  sermons: SermonData[]
}) =>
  renderWithProviders(
    <PlaylistSummaryFooter
      sermons={sermons}
      contentPull={shared(0)}
      reserveHeight={reserveHeight}
      onPressPreacher={onPressPreacher}
      separatorColor='rgba(255,255,255,0.2)'
      onPressPreachersTitle={onPressPreachersTitle}
    />,
    {
      AdditionalWrapper: themedWrapperFor(isDark ? DarkTheme : LightTheme, !isDark),
    },
  )

describe('<PlaylistSummaryFooter>', () => {
  test('renders singular count without duration when duration is unknown', async () => {
    await renderFooter({ sermons: [buildSermon({ durationSeconds: null, id: 's1' })] })

    expect(screen.getByText('1 проповедь')).toBeTruthy()
  })

  test('omits the duration part when the total is under a minute', async () => {
    await renderFooter({
      sermons: [
        buildSermon({ durationSeconds: 20, id: 's1' }),
        buildSermon({ durationSeconds: 30, id: 's2' }),
      ],
    })

    expect(screen.getByText('2 проповеди')).toBeTruthy()
  })

  test('omits the duration part at 59 seconds', async () => {
    await renderFooter({
      sermons: [buildSermon({ durationSeconds: 59, id: 's1' })],
    })

    expect(screen.getByText('1 проповедь')).toBeTruthy()
  })

  test('renders few-form count with formatted duration', async () => {
    await renderFooter({
      sermons: [
        buildSermon({ durationSeconds: 1800, id: 's1' }),
        buildSermon({ durationSeconds: 1800, id: 's2' }),
      ],
    })

    expect(screen.getByText('2 проповеди, 1 час')).toBeTruthy()
  })

  test('renders many-form hours with the count for long playlists', async () => {
    await renderFooter({
      sermons: [1, 2, 3, 4, 5].map(index =>
        buildSermon({ durationSeconds: 7200, id: `s${index}` }),
      ),
    })

    expect(screen.getByText('5 проповедей, 10 часов')).toBeTruthy()
  })

  test('renders many-form count without duration part when any is unknown', async () => {
    await renderFooter({
      sermons: [
        buildSermon({ durationSeconds: 600, id: 's1' }),
        buildSermon({ durationSeconds: undefined, id: 's2' }),
        buildSermon({ durationSeconds: 600, id: 's3' }),
        buildSermon({ durationSeconds: 600, id: 's4' }),
        buildSermon({ durationSeconds: 600, id: 's5' }),
      ],
    })

    expect(screen.getByText('5 проповедей')).toBeTruthy()
  })

  test('renders nothing for an empty playlist', async () => {
    await renderFooter({ sermons: [] })

    expect(screen.queryByText(/проповед/)).toBeNull()
  })

  test('renders a top divider with the separator color', async () => {
    const { toJSON } = await renderFooter({
      sermons: [buildSermon({ durationSeconds: 60, id: 's1' })],
    })
    const seen = new WeakSet<object>()
    const tree = JSON.stringify(toJSON(), (_, value) => {
      if (typeof value !== 'object' || value === null) return value
      if (seen.has(value)) return undefined
      seen.add(value)
      return value
    })

    expect(tree).toContain('"borderTopWidth":')
    expect(tree).toContain('"borderTopColor":"rgba(255,255,255,0.2)"')
  })

  test('renders summary, slider title, captions and initials in the dark theme text color', async () => {
    await renderFooter({
      isDark: true,
      sermons: [buildSermon({ artist: PREACHER_ARTIST, durationSeconds: 60, id: 's1' })],
    })

    expect(screen.getByText('1 проповедь, 1 минута')).toHaveStyle({ color: DarkTheme.text })
    expect(screen.getByText(PREACHER_SHORT_NAME)).toHaveStyle({ color: DarkTheme.text })
    expect(screen.getByText('АА')).toHaveStyle({ color: DarkTheme.text })
    expect(screen.getByText(new RegExp(PREACHERS_TITLE))).toHaveStyle({
      color: DarkTheme.text,
    })
  })

  test('renders summary, slider title, captions and initials in the light theme text color', async () => {
    await renderFooter({
      sermons: [buildSermon({ artist: PREACHER_ARTIST, durationSeconds: 60, id: 's1' })],
    })

    expect(screen.getByText('1 проповедь, 1 минута')).toHaveStyle({ color: LightTheme.text })
    expect(screen.getByText(PREACHER_SHORT_NAME)).toHaveStyle({ color: LightTheme.text })
    expect(screen.getByText('АА')).toHaveStyle({ color: LightTheme.text })
    expect(screen.getByText(new RegExp(PREACHERS_TITLE))).toHaveStyle({
      color: LightTheme.text,
    })
  })

  test('renders preachers slider title when at least one preacher exists', async () => {
    await renderFooter({
      sermons: [buildSermon({ artist: PREACHER_ARTIST, id: 's1' })],
    })

    expect(screen.getByLabelText(PREACHERS_TITLE)).toBeTruthy()
  })

  test('renders preacher short name caption for a full-name artist', async () => {
    await renderFooter({
      sermons: [buildSermon({ artist: PREACHER_ARTIST, id: 's1' })],
    })

    expect(screen.getByText(PREACHER_SHORT_NAME)).toBeTruthy()
  })

  test('does not render preachers slider when all artists are blank', async () => {
    await renderFooter({
      sermons: [buildSermon({ artist: '   ', id: 's1' }), buildSermon({ artist: '', id: 's2' })],
    })

    expect(screen.queryByText(new RegExp(PREACHERS_TITLE))).toBeNull()
  })

  test('invokes onPressPreachersTitle when the slider title is pressed', async () => {
    const onPressPreachersTitle = jest.fn()
    await renderFooter({
      onPressPreachersTitle,
      sermons: [buildSermon({ artist: PREACHER_ARTIST, id: 's1' })],
    })

    fireEvent.press(screen.getByLabelText(PREACHERS_TITLE))

    expect(onPressPreachersTitle).toHaveBeenCalledTimes(1)
  })

  test('forwards a preacher card press to the owner', async () => {
    const onPressPreacher = jest.fn()
    await renderFooter({
      onPressPreacher,
      sermons: [buildSermon({ artist: PREACHER_ARTIST, id: 's1' })],
    })

    fireEvent.press(screen.getByText(PREACHER_SHORT_NAME))

    expect(onPressPreacher).toHaveBeenCalledWith(PREACHER_ARTIST)
  })

  test('renders preacher initials in a round icon view with numeric borderRadius', async () => {
    await renderFooter({
      sermons: [buildSermon({ artist: PREACHER_ARTIST, id: 's1' })],
    })

    const initials = screen.getByText('АА')
    const avatarStyle = StyleSheet.flatten(initials.parent?.props.style)

    expect(avatarStyle?.width).toEqual(avatarStyle?.height)
    expect(avatarStyle?.borderRadius).toBe(Number(avatarStyle?.width) / 2)
  })
})
