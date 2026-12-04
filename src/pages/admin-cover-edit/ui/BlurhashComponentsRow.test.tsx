import { fireEvent, screen } from '@testing-library/react-native'
import { type ReactNode, useState } from 'react'
import { Text } from 'react-native'
import { renderWithProviders } from 'shared/mocks'
import { buildToggleColors } from 'shared/ui'
import { DarkTheme, LightTheme, type ThemeColors } from 'shared/ui/theme'
import { ThemeContext } from 'shared/ui/theme/ThemeContext/themeContext'
import { type BlurhashComponents } from '../lib/useCoverRecalculate'
import { BlurhashComponentsRow } from './BlurhashComponentsRow'

const HORIZONTAL_LABEL = 'Компонентов по горизонтали'
const VERTICAL_LABEL = 'Компонентов по вертикали'
const LINEAR_LABEL = 'Линейная интерполяция'
const MORE_LABEL = 'Дополнительные настройки BlurHash'

const themedWrapperFor =
  (theme: ThemeColors, isLight: boolean) =>
  ({ children }: { children?: ReactNode }) => (
    <ThemeContext.Provider
      value={{ currentTheme: theme, isLight, themeMode: isLight ? 'light' : 'dark' }}
    >
      {children}
    </ThemeContext.Provider>
  )

const Harness = () => {
  const [components, setComponents] = useState<BlurhashComponents>({
    linear: true,
    x: 3,
    y: 2,
  })

  return (
    <>
      <BlurhashComponentsRow components={components} onChange={setComponents} />
      <Text>{`${components.x}x${components.y}`}</Text>
    </>
  )
}

describe('<BlurhashComponentsRow>', () => {
  test('keeps a cleared field empty so the user can type a new value', async () => {
    await renderWithProviders(<Harness />)

    await fireEvent.changeText(screen.getByLabelText(HORIZONTAL_LABEL), '')
    expect(screen.getByLabelText(HORIZONTAL_LABEL).props.value).toBe('')

    await fireEvent.changeText(screen.getByLabelText(HORIZONTAL_LABEL), '5')
    expect(screen.getByText('5x2')).toBeTruthy()
  })

  test('clamps an out-of-range value into 1..9', async () => {
    await renderWithProviders(<Harness />)

    await fireEvent.changeText(screen.getByLabelText(VERTICAL_LABEL), '0')

    expect(screen.getByText('3x1')).toBeTruthy()
  })

  test('restores the committed value when an empty field loses focus', async () => {
    await renderWithProviders(<Harness />)

    const input = screen.getByLabelText(HORIZONTAL_LABEL)
    await fireEvent.changeText(input, '')
    await fireEvent(input, 'blur')

    expect(screen.getByLabelText(HORIZONTAL_LABEL).props.value).toBe('3')
    expect(screen.getByText('3x2')).toBeTruthy()
  })

  test('paints the linear toggle with the shared theme switch colours', async () => {
    for (const [theme, isLight] of [
      [LightTheme, true],
      [DarkTheme, false],
    ] as const) {
      const { unmount } = await renderWithProviders(<Harness />, {
        AdditionalWrapper: themedWrapperFor(theme, isLight),
      })

      await fireEvent.press(screen.getByLabelText(MORE_LABEL))
      const toggle = screen.getByLabelText(LINEAR_LABEL)
      const expected = buildToggleColors(theme)

      // iOS keeps the tint family; the Android/web track/thumb props ride along
      // through the same helper and are covered by its own unit test.
      expect(toggle.props.onTintColor).toBe(expected.onTintColor)
      expect(toggle.props.thumbTintColor).toBe(expected.thumbTintColor)
      expect(toggle.props.activeThumbColor).toBe(expected.activeThumbColor)
      expect(toggle.props.tintColor).toBe(expected.tintColor)

      await unmount()
    }
  })
})
