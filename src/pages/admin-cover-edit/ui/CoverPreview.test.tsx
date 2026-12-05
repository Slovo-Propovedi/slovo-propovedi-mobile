import { fireEvent, screen } from '@testing-library/react-native'
import { type ReactNode } from 'react'
import { StyleSheet } from 'react-native'
import { renderWithProviders } from 'shared/mocks'
import { GLASS } from 'shared/ui'
import { DarkTheme, INDENTS, LightTheme, type ThemeColors } from 'shared/ui/theme'
import { ThemeContext } from 'shared/ui/theme/ThemeContext/themeContext'
import { CoverPreview } from './CoverPreview'

const CHANGE_LABEL = 'Сменить изображение'
const OPEN_LABEL = 'Открыть обложку'
const GLYPH_FONT = 'ionicons'
const URI = 'https://cdn.test/cover.jpg'

const themedWrapperFor =
  (theme: ThemeColors, isLight: boolean) =>
  ({ children }: { children?: ReactNode }) => (
    <ThemeContext.Provider
      value={{ currentTheme: theme, isLight, themeMode: isLight ? 'light' : 'dark' }}
    >
      {children}
    </ThemeContext.Provider>
  )

const renderPreview = async ({ isChanging = false } = {}) => {
  const onChangeImage = jest.fn()
  const onImageSize = jest.fn()
  const onOpenViewer = jest.fn()

  await renderWithProviders(
    <CoverPreview
      uri={URI}
      isChanging={isChanging}
      onImageSize={onImageSize}
      onOpenViewer={onOpenViewer}
      onChangeImage={onChangeImage}
    />,
  )

  return { onChangeImage, onImageSize, onOpenViewer }
}

const renderThemedPreview = (theme: ThemeColors, isLight: boolean) =>
  renderWithProviders(
    <CoverPreview
      uri={URI}
      isChanging={false}
      onImageSize={jest.fn()}
      onOpenViewer={jest.fn()}
      onChangeImage={jest.fn()}
    />,
    { AdditionalWrapper: themedWrapperFor(theme, isLight) },
  )

const findGlassLayers = () =>
  screen.root?.queryAll(instance => instance.props.intensity === GLASS.blur.intensity) ?? []

const findGlyphColors = () =>
  screen.root
    ?.queryAll(node => StyleSheet.flatten(node.props.style)?.fontFamily === GLYPH_FONT)
    .map(node => StyleSheet.flatten(node.props.style)?.color) ?? []

describe('<CoverPreview>', () => {
  test('overlays a glass icon-only change button on the preview top-right', async () => {
    const { onChangeImage } = await renderPreview()

    const button = screen.getByRole('button', { name: CHANGE_LABEL })
    expect(screen.queryByText(CHANGE_LABEL)).toBeNull()
    // The positioning lives on the glass host; the pressable fills it.
    expect(StyleSheet.flatten(button.parent?.props.style)).toMatchObject({
      position: 'absolute',
      right: INDENTS.low,
      top: INDENTS.low,
    })
    // The shared glass recipe, not a plain translucent circle.
    expect(findGlassLayers()).toHaveLength(1)
    // The glyph grows inside the unchanged 48 dp touch target.
    const glyphSizes =
      screen.root
        ?.queryAll(node => StyleSheet.flatten(node.props.style)?.fontFamily === GLYPH_FONT)
        .map(node => StyleSheet.flatten(node.props.style)?.fontSize) ?? []
    expect(glyphSizes).toContain(26)

    await fireEvent.press(button)
    expect(onChangeImage).toHaveBeenCalledTimes(1)
  })

  test('opens the fullscreen viewer from the preview itself', async () => {
    const { onChangeImage, onOpenViewer } = await renderPreview()

    await fireEvent.press(screen.getByRole('button', { name: OPEN_LABEL }))

    expect(onOpenViewer).toHaveBeenCalledTimes(1)
    expect(onChangeImage).not.toHaveBeenCalled()
  })

  test('takes the change glyph ink from the theme so it stays visible on glass', async () => {
    for (const [theme, isLight] of [
      [LightTheme, true],
      [DarkTheme, false],
    ] as const) {
      const { unmount } = await renderThemedPreview(theme, isLight)

      expect(findGlyphColors()).toContain(theme.icon)
      expect(findGlyphColors()).not.toContain(theme.onPrimary)

      await unmount()
    }
  })

  test('locks the change button and spins with the theme ink while the upload runs', async () => {
    const theme = LightTheme

    await renderWithProviders(
      <CoverPreview
        uri={URI}
        isChanging
        onImageSize={jest.fn()}
        onOpenViewer={jest.fn()}
        onChangeImage={jest.fn()}
      />,
      { AdditionalWrapper: themedWrapperFor(theme, true) },
    )

    expect(screen.getByRole('button', { name: CHANGE_LABEL })).toBeDisabled()
    expect(findGlyphColors()).toHaveLength(0)

    const spinners = screen.root?.queryAll(node => node.type === 'ActivityIndicator') ?? []
    expect(spinners).toHaveLength(1)
    expect(spinners[0].props.color).toBe(theme.icon)
  })
})
