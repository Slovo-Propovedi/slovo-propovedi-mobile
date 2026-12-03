import { fireEvent, screen } from '@testing-library/react-native'
import { renderWithProviders } from 'shared/mocks'
import { CoverSamplingOverlay } from './CoverSamplingOverlay'
import { FULLSCREEN_CLOSE_LABEL } from './FullscreenOverlay'

const CONFIRM_LABEL = 'Подтвердить цвет'
const URI = 'https://cdn.test/cover.jpg'

const buffer = {
  data: Uint8Array.from([255, 0, 0, 255, 0, 0, 255, 255]),
  height: 1,
  sourceHeight: 1,
  sourceWidth: 2,
  width: 2,
}

const renderOverlay = async (initialColor = '#123456') => {
  const onClose = jest.fn()
  const onConfirm = jest.fn()
  const sample = jest.fn().mockResolvedValue(null)

  await renderWithProviders(
    <CoverSamplingOverlay
      uri={URI}
      buffer={buffer}
      sample={sample}
      onClose={onClose}
      onConfirm={onConfirm}
      initialColor={initialColor}
    />,
  )

  return { onClose, onConfirm, sample }
}

describe('<CoverSamplingOverlay>', () => {
  test('shows the glass confirm button and commits the shown color', async () => {
    const { onConfirm } = await renderOverlay()

    expect(screen.getByRole('button', { name: CONFIRM_LABEL })).toBeTruthy()

    fireEvent.press(screen.getByLabelText(CONFIRM_LABEL))

    expect(onConfirm).toHaveBeenCalledWith('#123456')
  })

  test('closes without committing from the backdrop', async () => {
    const { onClose, onConfirm } = await renderOverlay()

    fireEvent.press(screen.getAllByLabelText(FULLSCREEN_CLOSE_LABEL)[0])

    expect(onClose).toHaveBeenCalledTimes(1)
    expect(onConfirm).not.toHaveBeenCalled()
  })
})
