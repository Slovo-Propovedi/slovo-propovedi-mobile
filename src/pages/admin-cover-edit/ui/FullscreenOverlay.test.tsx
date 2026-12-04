import { fireEvent, screen } from '@testing-library/react-native'
import { type ReactNode } from 'react'
import { StyleSheet, Text } from 'react-native'
import { renderWithProviders } from 'shared/mocks'
import { GLASS } from 'shared/ui'
import { DarkTheme, LightTheme, type ThemeColors } from 'shared/ui/theme'
import { ThemeContext } from 'shared/ui/theme/ThemeContext/themeContext'
import {
  FULLSCREEN_CLOSE_LABEL,
  FULLSCREEN_GESTURE_ROOT_TEST_ID,
  FullscreenOverlay,
} from './FullscreenOverlay'

const findGlassLayers = () =>
  screen.root?.queryAll(instance => instance.props.intensity === GLASS.blur.intensity) ?? []

const themedWrapperFor =
  (theme: ThemeColors, isLight: boolean) =>
  ({ children }: { children?: ReactNode }) => (
    <ThemeContext.Provider
      value={{ currentTheme: theme, isLight, themeMode: isLight ? 'light' : 'dark' }}
    >
      {children}
    </ThemeContext.Provider>
  )

const renderThemedOverlay = (theme: ThemeColors, isLight: boolean) =>
  renderWithProviders(
    <FullscreenOverlay visible onClose={jest.fn()}>
      <Text>fullscreen content</Text>
    </FullscreenOverlay>,
    { AdditionalWrapper: themedWrapperFor(theme, isLight) },
  )

describe('<FullscreenOverlay>', () => {
  test('mounts a gesture-handler root inside the native modal', async () => {
    // Regression: a native `Modal` opens its own view hierarchy. Gesture
    // detectors inside it are only dispatched when the content is wrapped in a
    // `GestureHandlerRootView`; without that the sampling pan and the zoom
    // pinch/tap never received a touch, so the fullscreen content looked dead.
    await renderWithProviders(
      <FullscreenOverlay visible onClose={jest.fn()}>
        <Text>fullscreen content</Text>
      </FullscreenOverlay>,
    )

    expect(screen.getByTestId(FULLSCREEN_GESTURE_ROOT_TEST_ID)).toBeTruthy()
  })

  test('renders the close control in a round glass island and closes', async () => {
    const onClose = jest.fn()
    await renderWithProviders(
      <FullscreenOverlay visible onClose={onClose}>
        <Text>fullscreen content</Text>
      </FullscreenOverlay>,
    )

    // Two labelled close targets: the backdrop and the visible glass button.
    const close = screen.getAllByLabelText(FULLSCREEN_CLOSE_LABEL).at(-1)
    if (!close) throw new Error('close button is missing')

    expect(findGlassLayers()).toHaveLength(1)

    await fireEvent.press(close)
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  test('paints the close glyph with the theme ink so glass icons stay visible', async () => {
    for (const [theme, isLight] of [
      [LightTheme, true],
      [DarkTheme, false],
    ] as const) {
      const { unmount } = await renderThemedOverlay(theme, isLight)
      const glyphColors =
        screen.root
          ?.queryAll(node => StyleSheet.flatten(node.props.style)?.fontFamily === 'ionicons')
          .map(node => StyleSheet.flatten(node.props.style)?.color) ?? []

      expect(glyphColors).toContain(theme.icon)
      expect(glyphColors).not.toContain(theme.onPrimary)

      await unmount()
    }
  })
})
