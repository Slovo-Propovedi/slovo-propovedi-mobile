import { act, fireEvent, screen } from '@testing-library/react-native'
import { renderWithProviders } from 'shared/mocks'
import { CoverSamplingOverlay } from './CoverSamplingOverlay'
import { FULLSCREEN_CLOSE_LABEL } from './FullscreenOverlay'

const CONFIRM_LABEL = 'Подтвердить цвет'
const CANCEL_LABEL = 'Отмена'
const SURFACE_LABEL = 'sampling-surface'
const URI = 'https://cdn.test/cover.jpg'
const SURFACE_LAYOUT = { height: 100, width: 200, x: 0, y: 0 }
// The 2×1 buffer is red on the left and blue on the right: x=150 lands on blue.
const RIGHT_HALF = { x: 150, y: 50 }
const EXPECTED_PIXEL = { x: 1, y: 0 }
const LIVE_COLOR = '#0000ff'

const { __gestureMock } = jest.requireMock('react-native-gesture-handler') as {
  __gestureMock: {
    pan: () => Record<string, ((...args: unknown[]) => unknown) | undefined>
    reset: () => void
  }
}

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

const layOutSurface = async () => {
  await fireEvent(screen.getByTestId(SURFACE_LABEL), 'layout', {
    nativeEvent: { layout: SURFACE_LAYOUT },
  })
}

const runPan = async (handler: 'onBegin' | 'onEnd', point = RIGHT_HALF) => {
  await act(async () => {
    await __gestureMock.pan()[handler]?.(point)
  })
}

describe('<CoverSamplingOverlay>', () => {
  beforeEach(() => __gestureMock.reset())

  test('samples the live color under the finger and enables confirm', async () => {
    const { onConfirm } = await renderOverlay()
    await layOutSurface()

    expect(screen.getByRole('button', { name: CONFIRM_LABEL })).toBeDisabled()

    await runPan('onBegin')

    expect(screen.getByRole('button', { name: CONFIRM_LABEL })).not.toBeDisabled()

    fireEvent.press(screen.getByLabelText(CONFIRM_LABEL))

    expect(onConfirm).toHaveBeenCalledWith(LIVE_COLOR)
  })

  test('refines the color with a precise sample on release', async () => {
    const { sample } = await renderOverlay()
    await layOutSurface()

    await runPan('onBegin')
    await runPan('onEnd')

    expect(sample).toHaveBeenCalledWith(EXPECTED_PIXEL)
  })

  test('cancels without committing and is enabled before any color exists', async () => {
    const { onClose, onConfirm } = await renderOverlay()

    const cancel = screen.getByRole('button', { name: CANCEL_LABEL })
    expect(cancel).not.toBeDisabled()

    fireEvent.press(cancel)

    expect(onClose).toHaveBeenCalledTimes(1)
    expect(onConfirm).not.toHaveBeenCalled()
  })

  test('closes without committing from the backdrop', async () => {
    const { onClose, onConfirm } = await renderOverlay()

    fireEvent.press(screen.getAllByLabelText(FULLSCREEN_CLOSE_LABEL)[0])

    expect(onClose).toHaveBeenCalledTimes(1)
    expect(onConfirm).not.toHaveBeenCalled()
  })
})
