import { fireEvent, screen } from '@testing-library/react-native'
import { StyleSheet } from 'react-native'
import { Gesture } from 'react-native-gesture-handler'
import { renderWithProviders } from 'shared/mocks'
import { GLASS } from 'shared/ui'
import { CoverZoomViewer } from './CoverZoomViewer'

const URI = 'https://cdn.test/cover.jpg'
const CLOSE_LABEL = 'Закрыть просмотр'
const IMAGE_LABEL = 'Обложка'
const BLURHASH_LABEL = 'Полноэкранный предпросмотр BlurHash'

describe('<CoverZoomViewer>', () => {
  test('renders the cover at 1× and closes from the glass X', async () => {
    const onClose = jest.fn()
    await renderWithProviders(<CoverZoomViewer visible uri={URI} onClose={onClose} />)

    const image = screen.getByLabelText(IMAGE_LABEL)
    expect(image.props.source).toEqual({ uri: URI })

    // Regression: the image canvas must fill the screen absolutely and start at
    // scale 1. The old flex canvas inside a centered container collapsed its
    // width to zero, leaving only the black backdrop visible.
    const canvas = StyleSheet.flatten(screen.getByTestId('cover-zoom-canvas').props.style)
    expect(canvas).toMatchObject({
      bottom: 0,
      left: 0,
      position: 'absolute',
      right: 0,
      top: 0,
    })
    expect(canvas.transform).toEqual([{ translateX: 0 }, { translateY: 0 }, { scale: 1 }])

    const closeButton = screen.getByLabelText(CLOSE_LABEL)

    const glassLayers =
      screen.root?.queryAll(instance => instance.props.intensity === GLASS.blur.intensity) ?? []
    expect(glassLayers.length).toBeGreaterThan(0)

    await fireEvent.press(closeButton)

    expect(onClose).toHaveBeenCalledTimes(1)
  })

  test('wires pinch zoom and double-tap, with no single-tap close gesture', async () => {
    const pinch = jest.spyOn(Gesture, 'Pinch')
    const tap = jest.spyOn(Gesture, 'Tap')
    try {
      await renderWithProviders(<CoverZoomViewer visible uri={URI} onClose={jest.fn()} />)

      expect(pinch).toHaveBeenCalledTimes(1)
      // Only the double-tap gesture exists: a single image tap must not close.
      expect(tap).toHaveBeenCalledTimes(1)
    } finally {
      pinch.mockRestore()
      tap.mockRestore()
    }
  })

  test('reuses the same base for another source and label', async () => {
    await renderWithProviders(
      <CoverZoomViewer
        visible
        onClose={jest.fn()}
        imageLabel={BLURHASH_LABEL}
        uri='data:image/png;base64,AAAA'
      />,
    )

    expect(screen.getByLabelText(BLURHASH_LABEL).props.source).toEqual({
      uri: 'data:image/png;base64,AAAA',
    })
  })

  test('shows nothing while hidden', async () => {
    await renderWithProviders(<CoverZoomViewer uri={URI} visible={false} onClose={jest.fn()} />)

    expect(screen.queryByLabelText(IMAGE_LABEL)).toBeNull()
  })
})
