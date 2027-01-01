import { Gesture, type GestureTouchEvent } from 'react-native-gesture-handler'
import { withTiming } from 'react-native-reanimated'
import { MENU_TOUCH_GLOW_FADE_IN_MS, MENU_TOUCH_GLOW_FADE_OUT_MS } from './menuConstants'
import { type MenuDragValues } from './useMenuDragValues'

const placeGlow = (drag: MenuDragValues, event: GestureTouchEvent) => {
  'worklet'
  const touch = event.changedTouches[0] ?? event.allTouches[0]
  if (!touch) return
  drag.glowX.value = touch.x
  drag.glowY.value = touch.y
}

const hideGlow = (drag: MenuDragValues) => {
  'worklet'
  drag.glowOpacity.value = withTiming(0, { duration: MENU_TOUCH_GLOW_FADE_OUT_MS })
}

/**
 * Never-claiming touch glow tracker: the pan only drives the glow shared values
 * from raw touches (RNGH delivers touch callbacks regardless of activation), so
 * the glow follows the finger during a pan drag and during a native inner
 * scroll — the gesture never activates and never writes drag/jelly values.
 * @param drag - Shared values driven by the glow.
 * @returns The pan gesture carrying only the glow touch callbacks.
 */
export const createMenuGlowPanGesture = (drag: MenuDragValues): ReturnType<typeof Gesture.Pan> =>
  Gesture.Pan()
    .onTouchesDown(event => {
      'worklet'
      placeGlow(drag, event)
      drag.glowOpacity.value = withTiming(1, { duration: MENU_TOUCH_GLOW_FADE_IN_MS })
    })
    .onTouchesMove(event => {
      'worklet'
      placeGlow(drag, event)
    })
    .onTouchesUp(() => {
      'worklet'
      hideGlow(drag)
    })
    .onTouchesCancelled(() => {
      'worklet'
      hideGlow(drag)
    })
