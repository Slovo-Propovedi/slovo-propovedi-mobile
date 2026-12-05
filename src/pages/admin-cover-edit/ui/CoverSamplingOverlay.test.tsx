import { act, fireEvent, screen } from '@testing-library/react-native'
import * as Reanimated from 'react-native-reanimated'
import { renderWithProviders } from 'shared/mocks'
import { usePersistentSharedValue } from 'shared/mocks/usePersistentSharedValue'
import { type SamplingBuffer, type SamplingMode } from '../lib/samplingBuffer'
import { CoverSamplingOverlay } from './CoverSamplingOverlay'
import { FULLSCREEN_GESTURE_ROOT_TEST_ID } from './FullscreenOverlay'

const CONFIRM_LABEL = 'Подтвердить цвет'
const CANCEL_LABEL = 'Отмена'
const ZOOM_IN_LABEL = 'Увеличить'
const ZOOM_OUT_LABEL = 'Уменьшить'
const SURFACE_LABEL = 'sampling-surface'
const URI = 'https://cdn.test/cover.jpg'
const SURFACE_LAYOUT = { height: 100, width: 200, x: 0, y: 0 }
// The 2×1 buffer is red on the left and blue on the right: x=150 lands on blue.
const RIGHT_HALF = { x: 150, y: 50 }
const EXPECTED_PIXEL = { x: 1, y: 0 }
const LIVE_COLOR = '#0000ff'

// 4×1 buffer: red, green, blue, yellow. At 2× a touch at x=175 reads the third
// pixel (blue) instead of the fourth (yellow) it hits at 1×.
const WIDE_BUFFER: SamplingBuffer = {
  data: Uint8Array.from([255, 0, 0, 255, 0, 255, 0, 255, 0, 0, 255, 255, 255, 255, 0, 255]),
  height: 1,
  sourceHeight: 1,
  sourceLeft: 0,
  sourceTop: 0,
  sourceWidth: 4,
  width: 4,
}

// On the 200×100 surface the full-screen buffer leaves both island homes over
// the image: these points land off the islands, on the zoom island and on the
// top island respectively.
const OFF_ISLANDS_IMAGE_POINT = { x: 10, y: 20 }
const ZOOM_ISLAND_IMAGE_POINT = { x: 30, y: 50 }
const TOP_ISLAND_IMAGE_POINT = { x: 150, y: 20 }

const ZOOMED_POINT = { x: 175, y: 25 }
const ZOOMED_COLOR = '#0000ff'
const ZOOMED_PIXEL = { x: 2, y: 0 }
// Panning the viewport left by the full range maps the same touch to the
// second pixel of the 4-px buffer.
const SCROLLED_COLOR = '#00ff00'
const SCROLLED_PIXEL = { x: 1, y: 0 }
// At 4× the point maps to pixel 1 of the strip (blue) and stays inside the strip.
const STRIP_ZOOMED_POINT = { x: 110, y: 30 }

const { __gestureMock } = jest.requireMock('react-native-gesture-handler') as {
  __gestureMock: {
    pan: (index?: number) => Record<string, ((...args: unknown[]) => unknown) | undefined>
    pans: () => Record<string, ((...args: unknown[]) => unknown) | undefined>[]
    reset: () => void
  }
}

const buffer: SamplingBuffer = {
  data: Uint8Array.from([255, 0, 0, 255, 0, 0, 255, 255]),
  height: 1,
  sourceHeight: 1,
  sourceLeft: 0,
  sourceTop: 0,
  sourceWidth: 2,
  width: 2,
}

const STRIP_BUFFER: SamplingBuffer = { ...buffer, sourceTop: 9 }

// 2×2 buffer: red, green / blue, white. In a 200×100 screen its contain rect is
// 100×100 centred at x 50..150, so x=10 is letterbox at 1× and image at 2×.
const SQUARE_BUFFER: SamplingBuffer = {
  data: Uint8Array.from([255, 0, 0, 255, 0, 255, 0, 255, 0, 0, 255, 255, 255, 255, 255, 255]),
  height: 2,
  sourceHeight: 2,
  sourceLeft: 0,
  sourceTop: 0,
  sourceWidth: 2,
  width: 2,
}
const LETTERBOX_POINT = { x: 10, y: 50 }
const SQUARE_GREEN = '#00ff00'
const SQUARE_WHITE = '#ffffff'
const BOTTOM_LEFT_PIXEL = { x: 0, y: 1 }

const renderOverlay = async ({
  initialColor = '#123456',
  mode = 'full',
  samplingBuffer = buffer,
}: {
  initialColor?: string
  mode?: SamplingMode
  samplingBuffer?: SamplingBuffer
} = {}) => {
  const onClose = jest.fn()
  const onConfirm = jest.fn()
  const sample = jest.fn().mockResolvedValue(null)

  await renderWithProviders(
    <CoverSamplingOverlay
      uri={URI}
      mode={mode}
      sample={sample}
      onClose={onClose}
      onConfirm={onConfirm}
      buffer={samplingBuffer}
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

const runPan = async (handler: 'onBegin' | 'onEnd' | 'onUpdate', point = RIGHT_HALF) => {
  await act(async () => {
    await __gestureMock.pan()[handler]?.(point)
  })
}

// The last gesture created by the re-render is the horizontal scrollbar thumb.
const dragHorizontalScrollbar = async (deltaX: number) => {
  const pans = __gestureMock.pans()
  const horizontal = pans[pans.length - 1]

  await act(async () => {
    horizontal.onStart?.({})
    horizontal.onUpdate?.({ translationX: deltaX })
  })
}

describe('<CoverSamplingOverlay>', () => {
  // The overlay allocates its shared values in a stable order: dodge, panX,
  // panY, zoom, zoomDodge. The eyedropper adds square-left, square-top, color
  // and finally `hasFinger`, so the last allocated value is the square's
  // visibility flag.
  // The tests below reach the raw holders to simulate UI-thread writes that the
  // synchronous reanimated mock cannot interleave.
  const sharedValues: Array<{ value: number }> = []

  beforeEach(() => {
    __gestureMock.reset()
    sharedValues.length = 0
    jest.spyOn(Reanimated, 'useSharedValue').mockImplementation(((initial: number) => {
      const holder = usePersistentSharedValue(initial)

      sharedValues.push(holder)

      return holder
    }) as unknown as typeof Reanimated.useSharedValue)
  })

  afterEach(() => jest.restoreAllMocks())

  test('samples the live color under the finger and enables confirm', async () => {
    const { onConfirm } = await renderOverlay()
    await layOutSurface()

    expect(screen.getByRole('button', { name: CONFIRM_LABEL })).toBeDisabled()

    await runPan('onBegin')

    expect(screen.getByRole('button', { name: CONFIRM_LABEL })).not.toBeDisabled()

    await fireEvent.press(screen.getByLabelText(CONFIRM_LABEL))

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

    await fireEvent.press(cancel)

    expect(onClose).toHaveBeenCalledTimes(1)
    expect(onConfirm).not.toHaveBeenCalled()
  })

  test('does not close from a backdrop tap, leaving the cancel cross in charge', async () => {
    const { onClose, onConfirm } = await renderOverlay()

    await fireEvent.press(screen.getByTestId(FULLSCREEN_GESTURE_ROOT_TEST_ID))

    expect(onClose).not.toHaveBeenCalled()
    expect(onConfirm).not.toHaveBeenCalled()
  })

  // The backdrop is not part of the picture: a letterbox touch must neither
  // show the floating square nor read a color, and re-entering the image
  // resumes sampling.
  test('maps only touches inside the drawn image: letterbox is off-image', async () => {
    await renderOverlay({ samplingBuffer: SQUARE_BUFFER })
    await layOutSurface()

    const hasFinger = sharedValues[sharedValues.length - 1]
    const confirm = screen.getByRole('button', { name: CONFIRM_LABEL })

    await runPan('onBegin', LETTERBOX_POINT)
    expect(hasFinger.value).toBe(0)
    expect(confirm).toBeDisabled()

    await runPan('onBegin', { x: 100, y: 50 })
    expect(hasFinger.value).toBe(1)
    expect(confirm).not.toBeDisabled()
  })

  test('hides the square off-image below full zoom coverage', async () => {
    await renderOverlay({ samplingBuffer: SQUARE_BUFFER })
    await layOutSurface()

    await fireEvent.press(screen.getByLabelText(ZOOM_IN_LABEL))
    expect(screen.getByText('1.5x')).toBeTruthy()

    const hasFinger = sharedValues[sharedValues.length - 1]

    // The 1.5× image is 150 pt wide in a 200 pt screen: x=10 is still backdrop.
    await runPan('onBegin', { x: 10, y: 50 })
    expect(hasFinger.value).toBe(0)
  })

  // Both islands at home on the 200×100 surface: the top one at 64..184 ×
  // 16..72, the zoom one at 20..180 × 28..84. The 2×1 buffer fills the screen.
  test('dodges both islands per move while the finger is over the image', async () => {
    await renderOverlay()
    await layOutSurface()

    const topDodge = sharedValues[0]
    const zoomDodge = sharedValues[4]

    await runPan('onBegin', OFF_ISLANDS_IMAGE_POINT)
    expect(topDodge.value).toBe(0)
    expect(zoomDodge.value).toBe(0)

    // Mid-drag (no release): the zoom island dodges as soon as the finger
    // reaches its home zone over the image.
    await runPan('onUpdate', ZOOM_ISLAND_IMAGE_POINT)
    expect(zoomDodge.value).not.toBe(0)
    expect(topDodge.value).toBe(0)

    // Still one drag: moving onto the top island dodges it and returns the
    // zoom island home without a release.
    await runPan('onUpdate', TOP_ISLAND_IMAGE_POINT)
    expect(topDodge.value).toBe(1)
    expect(zoomDodge.value).toBe(0)

    await runPan('onUpdate', OFF_ISLANDS_IMAGE_POINT)
    expect(topDodge.value).toBe(0)
    expect(zoomDodge.value).toBe(0)
  })

  // The square buffer leaves a letterbox outside x 50..150 at 1×, so a point
  // over an island can still sit on the backdrop.
  test('keeps both islands home while the finger is over the backdrop', async () => {
    await renderOverlay({ samplingBuffer: SQUARE_BUFFER })
    await layOutSurface()

    const topDodge = sharedValues[0]
    const zoomDodge = sharedValues[4]

    // x=170 is letterbox and lies over both island homes.
    await runPan('onBegin', { x: 170, y: 30 })
    expect(topDodge.value).toBe(0)
    expect(zoomDodge.value).toBe(0)

    // Moving onto the image dodges the islands again.
    await runPan('onUpdate', { x: 100, y: 50 })
    expect(zoomDodge.value).not.toBe(0)
    expect(topDodge.value).toBe(1)

    // Leaving the image behind the zoom island returns it home, not the finger.
    await runPan('onUpdate', { x: 30, y: 50 })
    expect(zoomDodge.value).toBe(0)
  })

  test('does not dodge over the letterbox still present at zoom', async () => {
    await renderOverlay({ samplingBuffer: SQUARE_BUFFER })
    await layOutSurface()

    await fireEvent.press(screen.getByLabelText(ZOOM_IN_LABEL))
    expect(screen.getByText('1.5x')).toBeTruthy()

    const zoomDodge = sharedValues[4]

    // At 1.5× the image starts at x=25: x=22 is backdrop over the zoom island.
    await runPan('onBegin', { x: 22, y: 50 })
    expect(zoomDodge.value).toBe(0)

    // x=30 maps inside the enlarged image, so the island dodges.
    await runPan('onUpdate', { x: 30, y: 50 })
    expect(zoomDodge.value).not.toBe(0)
  })

  test('returns both islands home when the gesture ends', async () => {
    await renderOverlay()
    await layOutSurface()

    const topDodge = sharedValues[0]
    const zoomDodge = sharedValues[4]

    await runPan('onBegin', { x: 100, y: 50 })
    expect(topDodge.value).toBe(1)
    expect(zoomDodge.value).not.toBe(0)

    await runPan('onEnd', { x: 100, y: 50 })
    expect(topDodge.value).toBe(0)
    expect(zoomDodge.value).toBe(0)
  })

  test('a release on the backdrop does not commit a stale sample', async () => {
    const { sample } = await renderOverlay({ samplingBuffer: SQUARE_BUFFER })
    await layOutSurface()

    await runPan('onBegin', { x: 100, y: 50 })
    await runPan('onUpdate', LETTERBOX_POINT)
    await runPan('onEnd', LETTERBOX_POINT)

    expect(sharedValues[sharedValues.length - 1].value).toBe(0)
    expect(sample).not.toHaveBeenCalled()
  })

  test('samples from the strip region and offsets the precise crop', async () => {
    const { onConfirm, sample } = await renderOverlay({
      mode: 'strip',
      samplingBuffer: STRIP_BUFFER,
    })
    await layOutSurface()

    expect(screen.getByLabelText('Нижняя полоса обложки')).toBeTruthy()

    await runPan('onBegin')
    await runPan('onEnd')

    expect(sample).toHaveBeenCalledWith({ x: 1, y: 9 })

    await fireEvent.press(screen.getByLabelText(CONFIRM_LABEL))
    expect(onConfirm).toHaveBeenCalledWith(LIVE_COLOR)
  })

  test('samples the correct pixel through a 2× zoom', async () => {
    const { onConfirm, sample } = await renderOverlay({ samplingBuffer: WIDE_BUFFER })
    await layOutSurface()

    await fireEvent.press(screen.getByLabelText(ZOOM_IN_LABEL))
    await fireEvent.press(screen.getByLabelText(ZOOM_IN_LABEL))
    expect(screen.getByText('2x')).toBeTruthy()

    await runPan('onBegin', ZOOMED_POINT)
    await runPan('onEnd', ZOOMED_POINT)

    expect(sample).toHaveBeenCalledWith(ZOOMED_PIXEL)

    await fireEvent.press(screen.getByLabelText(CONFIRM_LABEL))
    expect(onConfirm).toHaveBeenCalledWith(ZOOMED_COLOR)
  })

  test('samples through a scrollbar pan offset', async () => {
    const { onConfirm, sample } = await renderOverlay({ samplingBuffer: WIDE_BUFFER })
    await layOutSurface()

    await fireEvent.press(screen.getByLabelText(ZOOM_IN_LABEL))
    await fireEvent.press(screen.getByLabelText(ZOOM_IN_LABEL))
    await dragHorizontalScrollbar(-45)

    await runPan('onBegin', ZOOMED_POINT)
    await runPan('onEnd', ZOOMED_POINT)

    expect(sample).toHaveBeenCalledWith(SCROLLED_PIXEL)

    await fireEvent.press(screen.getByLabelText(CONFIRM_LABEL))
    expect(onConfirm).toHaveBeenCalledWith(SCROLLED_COLOR)
  })

  test('re-clamps a pan written mid-animation when the zoom-out settles', async () => {
    await renderOverlay({ samplingBuffer: WIDE_BUFFER })
    await layOutSurface()

    // Real animations settle asynchronously; capture their completions so a
    // scrollbar frame landing mid-animation can be replayed before the zoom
    // animation settles.
    const completions: Array<(finished: boolean) => void> = []
    jest.spyOn(Reanimated, 'withTiming').mockImplementation((toValue, _config, callback) => {
      if (typeof callback === 'function') completions.push(callback)

      return toValue
    })

    for (const _ of [0, 1]) await fireEvent.press(screen.getByLabelText(ZOOM_IN_LABEL))

    const panX = sharedValues[1]
    const zoom = sharedValues[3]
    expect(zoom.value).toBe(2)

    for (const _ of [0, 1]) await fireEvent.press(screen.getByLabelText(ZOOM_OUT_LABEL))
    expect(screen.getByText('1x')).toBeTruthy()

    // A drag frame writing pan directly cancels the reset animation, leaving
    // the offset stranded once the bar unmounts at 1x; the zoom completion must
    // re-clamp it or 1x sampling reads through a phantom offset.
    panX.value = 82
    const settleZoom = completions[completions.length - 1]
    expect(settleZoom).toBeDefined()

    await act(async () => {
      settleZoom?.(true)
    })

    expect(panX.value).toBe(0)
  })

  test('steps to 4x, disables zooming in and samples at max zoom', async () => {
    const { onConfirm, sample } = await renderOverlay({ samplingBuffer: WIDE_BUFFER })
    await layOutSurface()

    for (let step = 0; step < 5; step += 1)
      await fireEvent.press(screen.getByLabelText(ZOOM_IN_LABEL))

    expect(screen.getByText('4x')).toBeTruthy()
    expect(screen.getByRole('button', { name: ZOOM_IN_LABEL })).toBeDisabled()
    expect(screen.getByRole('button', { name: ZOOM_OUT_LABEL })).not.toBeDisabled()

    await runPan('onBegin', ZOOMED_POINT)
    await runPan('onEnd', ZOOMED_POINT)

    expect(sample).toHaveBeenCalledWith(ZOOMED_PIXEL)

    await fireEvent.press(screen.getByLabelText(CONFIRM_LABEL))
    expect(onConfirm).toHaveBeenCalledWith(ZOOMED_COLOR)
  })

  test('samples inside the strip region at 4x zoom', async () => {
    const { onConfirm, sample } = await renderOverlay({
      mode: 'strip',
      samplingBuffer: STRIP_BUFFER,
    })
    await layOutSurface()

    for (let step = 0; step < 5; step += 1)
      await fireEvent.press(screen.getByLabelText(ZOOM_IN_LABEL))

    expect(screen.getByText('4x')).toBeTruthy()

    await runPan('onBegin', STRIP_ZOOMED_POINT)
    await runPan('onEnd', STRIP_ZOOMED_POINT)

    // The strip region pixel is offset back by `sourceTop` for the precise crop.
    expect(sample).toHaveBeenCalledWith({ x: 1, y: 9 })

    await fireEvent.press(screen.getByLabelText(CONFIRM_LABEL))
    expect(onConfirm).toHaveBeenCalledWith(ZOOMED_COLOR)
  })

  test('samples a letterboxed point once zoom makes the image cover the screen', async () => {
    const { onConfirm, sample } = await renderOverlay({ samplingBuffer: SQUARE_BUFFER })
    await layOutSurface()

    await runPan('onBegin', LETTERBOX_POINT)
    await runPan('onEnd', LETTERBOX_POINT)
    expect(sample).not.toHaveBeenCalled()

    await fireEvent.press(screen.getByLabelText(ZOOM_IN_LABEL))
    await fireEvent.press(screen.getByLabelText(ZOOM_IN_LABEL))
    expect(screen.getByText('2x')).toBeTruthy()

    await runPan('onBegin', LETTERBOX_POINT)
    await runPan('onEnd', LETTERBOX_POINT)

    // The 2× image extends over the 1× letterbox: the point now reads bottom-left.
    expect(sample).toHaveBeenCalledWith(BOTTOM_LEFT_PIXEL)

    await fireEvent.press(screen.getByLabelText(CONFIRM_LABEL))
    expect(onConfirm).toHaveBeenCalledWith(LIVE_COLOR)
  })

  test('pans across the full screen and samples the scrolled pixel', async () => {
    const { onConfirm } = await renderOverlay({ samplingBuffer: SQUARE_BUFFER })
    await layOutSurface()

    await runPan('onBegin', { x: 100, y: 99 })
    expect(onConfirm).not.toHaveBeenCalled()

    await fireEvent.press(screen.getByLabelText(ZOOM_IN_LABEL))
    await fireEvent.press(screen.getByLabelText(ZOOM_IN_LABEL))

    // The 2× content is 200 pt tall in a 100 pt screen, so the pan limit is 50.
    sharedValues[2].value = 50
    await runPan('onBegin', { x: 100, y: 99 })
    await runPan('onEnd', { x: 100, y: 99 })

    await fireEvent.press(screen.getByLabelText(CONFIRM_LABEL))
    expect(onConfirm).toHaveBeenCalledWith(SQUARE_GREEN)
    expect(onConfirm).not.toHaveBeenCalledWith(SQUARE_WHITE)
  })
})
