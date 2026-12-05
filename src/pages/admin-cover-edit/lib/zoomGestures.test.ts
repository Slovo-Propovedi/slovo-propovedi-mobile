import { createZoomGestureHandlers, MAX_ZOOM_SCALE } from './zoomGestures'

const makeState = () => ({
  panStartX: { value: 0 },
  panStartY: { value: 0 },
  pinchStartScale: { value: 1 },
  scale: { value: 1 },
  translateX: { value: 0 },
  translateY: { value: 0 },
})

const makeHandlers = (
  state: ReturnType<typeof makeState>,
  overrides: Partial<{ contentHeight: number; contentWidth: number }> = {},
) => {
  const onScaleSettled = jest.fn()

  return {
    handlers: createZoomGestureHandlers({
      contentHeight: overrides.contentHeight ?? 1000,
      contentWidth: overrides.contentWidth ?? 1000,
      onScaleSettled,
      state,
      viewportHeight: 400,
      viewportWidth: 400,
    }),
    onScaleSettled,
  }
}

describe('createZoomGestureHandlers', () => {
  test('continues the scale from the previous pinch instead of restarting at 1×', () => {
    const state = makeState()
    const { handlers } = makeHandlers(state)

    handlers.onPinchStart()
    handlers.onPinchUpdate(2)
    handlers.onPinchEnd()
    expect(state.scale.value).toBe(2)

    handlers.onPinchStart()
    handlers.onPinchUpdate(2)
    handlers.onPinchEnd()
    expect(state.scale.value).toBe(MAX_ZOOM_SCALE)
  })

  test('clamps a pinch at 1× and resets the pan when zooming all the way out', () => {
    const state = makeState()
    state.scale.value = 2
    state.translateX.value = 120
    state.translateY.value = -60
    const { handlers, onScaleSettled } = makeHandlers(state)

    handlers.onPinchStart()
    handlers.onPinchUpdate(0.25)
    handlers.onPinchEnd()

    expect(state.scale.value).toBe(1)
    expect(state.translateX.value).toBe(0)
    expect(state.translateY.value).toBe(0)
    expect(onScaleSettled).toHaveBeenLastCalledWith(1)
  })

  test('pans from the current offset and clamps to the scaled content', () => {
    const state = makeState()
    state.scale.value = 2
    state.translateX.value = 50
    state.translateY.value = -20
    const { handlers } = makeHandlers(state)

    handlers.onPanStart()
    handlers.onPanUpdate(20, 10)

    expect(state.translateX.value).toBe(70)
    expect(state.translateY.value).toBe(-10)

    handlers.onPanStart()
    handlers.onPanUpdate(5000, -5000)

    // 2× of 1000 over a 400 viewport: ±800 is the scrollable range.
    expect(state.translateX.value).toBe(800)
    expect(state.translateY.value).toBe(-800)
  })

  test('does not pan before the image is zoomed', () => {
    const state = makeState()
    const { handlers } = makeHandlers(state)

    handlers.onPanStart()
    handlers.onPanUpdate(50, 50)

    expect(state.translateX.value).toBe(0)
    expect(state.translateY.value).toBe(0)
  })

  test('double tap toggles against the current scale and announces the target', () => {
    const state = makeState()
    const { handlers, onScaleSettled } = makeHandlers(state)

    state.scale.value = 2.5
    handlers.onDoubleTap()
    expect(state.scale.value).toBe(1)
    expect(onScaleSettled).toHaveBeenLastCalledWith(1)

    handlers.onDoubleTap()
    expect(state.scale.value).toBe(2)
    expect(onScaleSettled).toHaveBeenLastCalledWith(2)
  })
})
