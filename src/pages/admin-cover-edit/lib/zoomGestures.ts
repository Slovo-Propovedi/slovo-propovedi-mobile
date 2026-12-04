import { withTiming } from 'react-native-reanimated'
import { scheduleOnRN } from 'react-native-worklets'
import { clampPan } from './samplingZoom'

export const MIN_ZOOM_SCALE = 1
export const MAX_ZOOM_SCALE = 4
export const DOUBLE_TAP_SCALE = 2

const clampScale = (scale: number): number =>
  Math.min(MAX_ZOOM_SCALE, Math.max(MIN_ZOOM_SCALE, scale))
/** Mutable shared-value shape the gesture handlers read and write. */
interface ZoomSharedState {
  panStartX: { value: number }
  panStartY: { value: number }
  pinchStartScale: { value: number }
  scale: { value: number }
  translateX: { value: number }
  translateY: { value: number }
}

/**
 * Gesture handlers of the fullscreen image viewer. Consecutive pinches are
 * continuous: each pinch saves the CURRENT scale as its base, so a new gesture
 * multiplies from where the previous one ended instead of restarting at 1×.
 * Pans likewise save the current offset and clamp to the scaled content.
 * @param params - Shared zoom/pan state, content viewport and settle callback.
 * @param params.contentHeight - Unscaled contain-frame height.
 * @param params.contentWidth - Unscaled contain-frame width.
 * @param params.onScaleSettled - Receives the scale after a pinch/double tap (JS).
 * @param params.state - Shared values mutated by the worklets.
 * @param params.viewportHeight - Screen height.
 * @param params.viewportWidth - Screen width.
 */
export const createZoomGestureHandlers = ({
  contentHeight,
  contentWidth,
  onScaleSettled,
  state,
  viewportHeight,
  viewportWidth,
}: {
  contentHeight: number
  contentWidth: number
  onScaleSettled: (scale: number) => void
  state: ZoomSharedState
  viewportHeight: number
  viewportWidth: number
}) => {
  const clampCurrentPan = (scale: number) => {
    'worklet'

    return clampPan(
      { x: state.translateX.value, y: state.translateY.value },
      contentWidth,
      contentHeight,
      viewportWidth,
      viewportHeight,
      scale,
    )
  }

  const onPinchStart = () => {
    'worklet'
    state.pinchStartScale.value = state.scale.value
  }

  const onPinchUpdate = (gestureScale: number) => {
    'worklet'
    state.scale.value = clampScale(state.pinchStartScale.value * gestureScale)
  }

  const onPinchEnd = () => {
    'worklet'
    const next = clampScale(state.scale.value)
    const settledScale = next <= MIN_ZOOM_SCALE ? MIN_ZOOM_SCALE : next

    state.scale.value = settledScale
    if (settledScale === MIN_ZOOM_SCALE) {
      state.translateX.value = 0
      state.translateY.value = 0
    } else {
      const clamped = clampCurrentPan(settledScale)
      state.translateX.value = clamped.x
      state.translateY.value = clamped.y
    }

    scheduleOnRN(onScaleSettled, settledScale)
  }

  const onPanStart = () => {
    'worklet'
    state.panStartX.value = state.translateX.value
    state.panStartY.value = state.translateY.value
  }

  const onPanUpdate = (translationX: number, translationY: number) => {
    'worklet'
    if (state.scale.value <= MIN_ZOOM_SCALE) return

    const clamped = clampPan(
      { x: state.panStartX.value + translationX, y: state.panStartY.value + translationY },
      contentWidth,
      contentHeight,
      viewportWidth,
      viewportHeight,
      state.scale.value,
    )
    state.translateX.value = clamped.x
    state.translateY.value = clamped.y
  }

  const onDoubleTap = () => {
    'worklet'
    const next = state.scale.value > MIN_ZOOM_SCALE ? MIN_ZOOM_SCALE : DOUBLE_TAP_SCALE

    state.scale.value = withTiming(next)
    if (next === MIN_ZOOM_SCALE) {
      state.translateX.value = withTiming(0)
      state.translateY.value = withTiming(0)
    } else {
      const clamped = clampCurrentPan(next)
      state.translateX.value = withTiming(clamped.x)
      state.translateY.value = withTiming(clamped.y)
    }

    scheduleOnRN(onScaleSettled, next)
  }

  return { onDoubleTap, onPanStart, onPanUpdate, onPinchEnd, onPinchStart, onPinchUpdate }
}
