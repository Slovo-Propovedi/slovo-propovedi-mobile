import { Gesture, type GestureType } from 'react-native-gesture-handler'
import { type SharedValue, withSpring } from 'react-native-reanimated'
import { computeJelly, rubberBandOffset } from './computeMenuAnimation'

const SETTLE_SPRING = { damping: 20, stiffness: 220 }
// Directional gate: vertical travel claims the drag; horizontal travel past
// the same slop fails the pan so sideways swipes never engage it.
const DRAG_OFFSET = 15

/**
 * Vertical drag of the open menu: the finger tracks 1:1 inside the free space
 * toward that edge, rubber-bands past it and squashes the menu through
 * `computeJelly`; releasing springs drag and jelly back to rest.
 * @param params - Drag shared values, free-space limits and drag enablement.
 * @param params.baseRadius - Resting corner radius of the menu.
 * @param params.canDrag - False when the menu scrolls internally (or on TV).
 * @param params.downLimit - Free space toward the bottom edge in px.
 * @param params.dragStart - Shared value holding the gesture start offset.
 * @param params.dragY - Shared vertical drag translation of the menu.
 * @param params.jellyRadius - Shared corner radius grown by over-drag.
 * @param params.jellyScaleX - Shared horizontal squash factor.
 * @param params.jellyScaleY - Shared vertical stretch factor.
 * @param params.upLimit - Free space toward the top edge in px.
 * @returns The pan gesture to attach over the menu container.
 */
export const createMenuPanGesture = ({
  baseRadius,
  canDrag,
  downLimit,
  dragStart,
  dragY,
  jellyRadius,
  jellyScaleX,
  jellyScaleY,
  upLimit,
}: {
  baseRadius: number
  canDrag: boolean
  downLimit: number
  dragStart: SharedValue<number>
  dragY: SharedValue<number>
  jellyRadius: SharedValue<number>
  jellyScaleX: SharedValue<number>
  jellyScaleY: SharedValue<number>
  upLimit: number
}): GestureType =>
  Gesture.Pan()
    .enabled(canDrag)
    .activeOffsetY([-DRAG_OFFSET, DRAG_OFFSET])
    .failOffsetX([-DRAG_OFFSET, DRAG_OFFSET])
    .onStart(() => {
      'worklet'
      dragStart.value = dragY.value
    })
    .onChange(event => {
      'worklet'
      const raw = dragStart.value + event.translationY
      const limit = raw < 0 ? upLimit : downLimit
      dragY.value = rubberBandOffset(raw, limit)
      const overDrag = Math.max(0, Math.abs(raw) - limit)
      const jelly = computeJelly({ baseRadius, overDrag })
      jellyScaleX.value = jelly.scaleX
      jellyScaleY.value = jelly.scaleY
      jellyRadius.value = jelly.borderRadius
    })
    .onFinalize(() => {
      'worklet'
      dragY.value = withSpring(0, SETTLE_SPRING)
      jellyScaleX.value = withSpring(1, SETTLE_SPRING)
      jellyScaleY.value = withSpring(1, SETTLE_SPRING)
      jellyRadius.value = withSpring(baseRadius, SETTLE_SPRING)
    })
