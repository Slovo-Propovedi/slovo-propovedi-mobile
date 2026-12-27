import { fireEvent, screen } from '@testing-library/react-native'
import { type ReactNode } from 'react'
import { type SermonData } from 'entities/sermon'
import { renderWithProviders } from 'shared/mocks'
import { DarkTheme, type ThemeColors } from 'shared/ui/theme'
import { ThemeContext } from 'shared/ui/theme/ThemeContext/themeContext'
import { PlaylistPreachersSlider } from './PlaylistPreachersSlider'

const buildSermon = (artist: string, id: string): SermonData => ({
  artist,
  artwork: null,
  id,
  title: `Проповедь ${id}`,
})

const SERMONS = [
  buildSermon('Вовк Андрей Александрович', 'sermon-1'),
  buildSermon('Иванов Иван Иванович', 'sermon-2'),
]

const themedWrapperFor =
  (theme: ThemeColors, isLight: boolean) =>
  ({ children }: { children?: ReactNode }) => (
    <ThemeContext.Provider
      value={{ currentTheme: theme, isLight, themeMode: isLight ? 'light' : 'dark' }}
    >
      {children}
    </ThemeContext.Provider>
  )

describe('<PlaylistPreachersSlider>', () => {
  test('invokes onPressPreacher with the pressed preacher artist', async () => {
    const onPressPreacher = jest.fn()
    await renderWithProviders(
      <PlaylistPreachersSlider sermons={SERMONS} onPressPreacher={onPressPreacher} />,
    )

    fireEvent.press(screen.getByText('Вовк А.А'))

    expect(onPressPreacher).toHaveBeenCalledWith('Вовк Андрей Александрович')
  })

  test('renders initials and caption in the dark theme text color', async () => {
    await renderWithProviders(<PlaylistPreachersSlider sermons={SERMONS} />, {
      AdditionalWrapper: themedWrapperFor(DarkTheme, false),
    })

    expect(screen.getByText('АА')).toHaveStyle({ color: DarkTheme.text })
    expect(screen.getByText('Вовк А.А')).toHaveStyle({ color: DarkTheme.text })
  })
})
