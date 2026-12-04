import { fireEvent, render, screen } from '@testing-library/react-native'
import { StyleSheet } from 'react-native'
import { makeMutable } from 'react-native-reanimated'
import { renderWithProviders } from 'shared/mocks'
import { DarkTheme, LightTheme, type ThemeColors } from 'shared/ui/theme'
import { ThemeContext } from 'shared/ui/theme/ThemeContext/themeContext'
import { SamplingZoomIsland } from './SamplingZoomIsland'

const ZOOM_OUT_LABEL = 'Уменьшить'
const ZOOM_IN_LABEL = 'Увеличить'

const ZOOM_ISLAND = { height: 56, left: 120, top: 728, width: 160 }

const renderThemedIsland = (theme: ThemeColors, isLight: boolean) =>
  render(
    <ThemeContext.Provider
      value={{ currentTheme: theme, isLight, themeMode: isLight ? 'light' : 'dark' }}
    >
      <SamplingZoomIsland
        stepIndex={0}
        onStep={jest.fn()}
        dodge={makeMutable(0)}
        islandRect={ZOOM_ISLAND}
      />
    </ThemeContext.Provider>,
  )

const renderIsland = async (stepIndex: number) => {
  const onStep = jest.fn()
  await renderWithProviders(
    <SamplingZoomIsland
      onStep={onStep}
      stepIndex={stepIndex}
      dodge={makeMutable(0)}
      islandRect={ZOOM_ISLAND}
    />,
  )

  return { onStep }
}

describe('<SamplingZoomIsland>', () => {
  test('shows 1x and only allows zooming in at the first step', async () => {
    const { onStep } = await renderIsland(0)

    expect(screen.getByText('1x')).toBeTruthy()
    expect(screen.getByRole('button', { name: ZOOM_OUT_LABEL })).toBeDisabled()
    expect(screen.getByRole('button', { name: ZOOM_IN_LABEL })).not.toBeDisabled()

    await fireEvent.press(screen.getByLabelText(ZOOM_IN_LABEL))
    expect(onStep).toHaveBeenCalledWith(1)
  })

  test('shows a fractional scale and allows stepping both ways', async () => {
    const { onStep } = await renderIsland(1)

    expect(screen.getByText('1.5x')).toBeTruthy()

    await fireEvent.press(screen.getByLabelText(ZOOM_OUT_LABEL))
    await fireEvent.press(screen.getByLabelText(ZOOM_IN_LABEL))

    expect(onStep).toHaveBeenNthCalledWith(1, -1)
    expect(onStep).toHaveBeenNthCalledWith(2, 1)
  })

  test('stops zooming in at 4x', async () => {
    const { onStep } = await renderIsland(5)

    expect(screen.getByText('4x')).toBeTruthy()
    expect(screen.getByRole('button', { name: ZOOM_IN_LABEL })).toBeDisabled()
    expect(screen.getByRole('button', { name: ZOOM_OUT_LABEL })).not.toBeDisabled()

    await fireEvent.press(screen.getByLabelText(ZOOM_OUT_LABEL))
    expect(onStep).toHaveBeenCalledWith(-1)
  })

  test('takes the glyph ink from the theme so glass icons stay visible', async () => {
    for (const [theme, isLight] of [
      [LightTheme, true],
      [DarkTheme, false],
    ] as const) {
      const { unmount } = await renderThemedIsland(theme, isLight)
      const glyphColors =
        screen.root
          ?.queryAll(node => StyleSheet.flatten(node.props.style)?.fontFamily === 'ionicons')
          .map(node => StyleSheet.flatten(node.props.style)?.color) ?? []

      expect(glyphColors).toContain(theme.icon)
      expect(glyphColors).not.toContain(theme.onPrimary)

      await unmount()
    }
  })

  test('follows the shared finger-dodge offset', async () => {
    await renderWithProviders(
      <SamplingZoomIsland
        stepIndex={0}
        onStep={jest.fn()}
        dodge={makeMutable(-42)}
        islandRect={ZOOM_ISLAND}
      />,
    )

    const transforms =
      screen.root
        ?.queryAll(node => Array.isArray(StyleSheet.flatten(node.props.style)?.transform))
        .map(node => StyleSheet.flatten(node.props.style).transform) ?? []

    expect(transforms).toContainEqual([{ translateX: -42 }])
  })
})
