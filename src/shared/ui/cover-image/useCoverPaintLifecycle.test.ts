import { act, renderHook } from '@testing-library/react-native'
import { useCoverPaintLifecycle } from './useCoverPaintLifecycle'

const SOURCE = 'https://example.com/image.jpg'

let deferredFrames: FrameRequestCallback[] = []

const drawFirstFrame = async () =>
  act(async () => {
    const frames = deferredFrames
    deferredFrames = []
    frames.forEach(frame => frame(0))
  })

const renderLifecycle = async (
  params: Partial<Parameters<typeof useCoverPaintLifecycle>[0]> = {},
) =>
  renderHook(() =>
    useCoverPaintLifecycle({
      deferFirstFrame: true,
      eager: false,
      isNear: true,
      onLoaded: jest.fn(),
      source: SOURCE,
      ...params,
    }),
  )

describe('useCoverPaintLifecycle', () => {
  beforeEach(() => {
    deferredFrames = []
    jest.spyOn(globalThis, 'requestAnimationFrame').mockImplementation(frame => {
      deferredFrames.push(frame)
      return deferredFrames.length
    })
    jest.spyOn(globalThis, 'cancelAnimationFrame').mockImplementation(() => {})
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  test('defers the decode one frame without deferring visibility', async () => {
    const { result } = await renderLifecycle()
    const initial = result.current.decodePlaceholder

    await drawFirstFrame()

    expect(initial).toBe(false)
    expect(result.current.decodePlaceholder).toBe(true)
  })

  test('a load releases the slot but does not paint; display paints', async () => {
    const onLoaded = jest.fn()
    const { result } = await renderLifecycle({ deferFirstFrame: false, eager: true, onLoaded })

    await act(async () => result.current.handleLoad())
    expect(onLoaded).toHaveBeenCalledTimes(1)
    expect(result.current.decodePlaceholder).toBe(true)

    await act(async () => result.current.handleDisplay())
    expect(result.current.decodePlaceholder).toBe(false)
  })

  test('does not decode a lazy cover that is still far from the viewport', async () => {
    const { result } = await renderLifecycle({ isNear: false })
    await drawFirstFrame()

    expect(result.current.decodePlaceholder).toBe(false)
  })
})
