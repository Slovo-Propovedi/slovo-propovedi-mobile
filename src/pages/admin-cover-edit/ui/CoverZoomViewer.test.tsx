import { fireEvent, screen } from '@testing-library/react-native'
import { renderWithProviders } from 'shared/mocks'
import { CoverZoomViewer } from './CoverZoomViewer'

const URI = 'https://cdn.test/cover.jpg'
const CLOSE_LABEL = 'Закрыть просмотр'
const IMAGE_LABEL = 'Обложка'

describe('<CoverZoomViewer>', () => {
  test('renders the cover and closes from the backdrop', async () => {
    const onClose = jest.fn()
    await renderWithProviders(<CoverZoomViewer visible uri={URI} onClose={onClose} />)

    expect(screen.getByLabelText(IMAGE_LABEL).props.source).toEqual({ uri: URI })

    await fireEvent.press(screen.getAllByLabelText(CLOSE_LABEL)[0])

    expect(onClose).toHaveBeenCalledTimes(1)
  })

  test('closes from the close button', async () => {
    const onClose = jest.fn()
    await renderWithProviders(<CoverZoomViewer visible uri={URI} onClose={onClose} />)

    const closeButton = screen.getAllByLabelText(CLOSE_LABEL).at(-1)
    if (!closeButton) throw new Error('close button is missing')

    await fireEvent.press(closeButton)

    expect(onClose).toHaveBeenCalledTimes(1)
  })

  test('shows nothing while hidden', async () => {
    await renderWithProviders(<CoverZoomViewer uri={URI} visible={false} onClose={jest.fn()} />)

    expect(screen.queryByLabelText(IMAGE_LABEL)).toBeNull()
  })
})
