import { fireEvent, screen } from '@testing-library/react-native'
import { renderWithProviders } from 'shared/mocks'
import { INDENTS } from 'shared/ui/theme'
import { CoverPreview } from './CoverPreview'

const CHANGE_LABEL = 'Сменить изображение'
const OPEN_LABEL = 'Открыть обложку'
const URI = 'https://cdn.test/cover.jpg'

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

describe('<CoverPreview>', () => {
  test('overlays an icon-only change button on the preview top-right', async () => {
    const { onChangeImage } = await renderPreview()

    const button = screen.getByRole('button', { name: CHANGE_LABEL })
    expect(screen.queryByText(CHANGE_LABEL)).toBeNull()
    expect(button).toHaveStyle({ position: 'absolute', right: INDENTS.low, top: INDENTS.low })

    await fireEvent.press(button)
    expect(onChangeImage).toHaveBeenCalledTimes(1)
  })

  test('opens the fullscreen viewer from the preview itself', async () => {
    const { onChangeImage, onOpenViewer } = await renderPreview()

    await fireEvent.press(screen.getByRole('button', { name: OPEN_LABEL }))

    expect(onOpenViewer).toHaveBeenCalledTimes(1)
    expect(onChangeImage).not.toHaveBeenCalled()
  })

  test('locks the change button while the upload runs', async () => {
    await renderPreview({ isChanging: true })

    expect(screen.getByRole('button', { name: CHANGE_LABEL })).toBeDisabled()
  })
})
