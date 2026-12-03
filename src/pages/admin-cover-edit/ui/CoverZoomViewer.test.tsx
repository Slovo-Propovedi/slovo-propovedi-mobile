import { fireEvent, screen } from '@testing-library/react-native'
import { StyleSheet } from 'react-native'
import { renderWithProviders } from 'shared/mocks'
import { GLASS } from 'shared/ui'
import { CoverZoomViewer } from './CoverZoomViewer'

const URI = 'https://cdn.test/cover.jpg'
const CLOSE_LABEL = 'Закрыть просмотр'
const IMAGE_LABEL = 'Обложка'

describe('<CoverZoomViewer>', () => {
  test('renders the cover and closes from the backdrop', async () => {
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

    await fireEvent.press(screen.getAllByLabelText(CLOSE_LABEL)[0])

    expect(onClose).toHaveBeenCalledTimes(1)
  })

  test('closes from the close button', async () => {
    const onClose = jest.fn()
    await renderWithProviders(<CoverZoomViewer visible uri={URI} onClose={onClose} />)

    const closeButton = screen.getAllByLabelText(CLOSE_LABEL).at(-1)
    if (!closeButton) throw new Error('close button is missing')

    const glassLayers =
      screen.root?.queryAll(instance => instance.props.intensity === GLASS.blur.intensity) ?? []
    expect(glassLayers.length).toBeGreaterThan(0)

    await fireEvent.press(closeButton)

    expect(onClose).toHaveBeenCalledTimes(1)
  })

  test('shows nothing while hidden', async () => {
    await renderWithProviders(<CoverZoomViewer uri={URI} visible={false} onClose={jest.fn()} />)

    expect(screen.queryByLabelText(IMAGE_LABEL)).toBeNull()
  })
})
