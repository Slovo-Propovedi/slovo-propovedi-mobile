import { type GestureType, type LegacyComposedGesture } from 'react-native-gesture-handler'
import { applyMenuDragPath } from './applyMenuDragPath'
import { createMenuGlowPanGesture } from './createMenuGlowPanGesture'
import { createMenuScrollPanGesture } from './createMenuScrollPanGesture'
import { type MenuScrollGateValues } from './menuScrollGate'
import { runMenuSettle } from './runMenuSettle'
import { type MenuDragValues } from './useMenuDragValues'

// Directional gate: vertical travel claims the drag; horizontal travel past
// the same slop fails the pan so sideways swipes never engage it.
const DRAG_OFFSET = 15

export type MenuPanGesture = GestureType | LegacyComposedGesture

/**
 * Vertical drag of the open menu with a pinned iOS-style rubber-band: from the
 * very first pixel the container barely moves (capped at
 * `MENU_RUBBER_BAND_CONTAINER_PX`) while the content layer slides inside it up
 * to `MENU_RUBBER_BAND_CONTENT_PX` in the same direction, and `computeJelly`
 * narrows the width on a pull down or widens it on a pull up while growing the
 * height. Releasing returns offsets deterministically with exactly one
 * overshoot past rest (two timing phases, no spring) and lets the deform cross
 * rest once (size-compensation arc) before settling — no back-and-forth wobble.
 * The touch glow is driven by RAW touches (RNGH delivers touch callbacks
 * regardless of activation), so it follows the finger both during the pan drag
 * and during a native inner scroll — touches never write drag/jelly values.
 * @param params - Drag shared values, drag/touch enablement and scroll gate.
 * @param params.baseRadius - Resting corner radius of the menu.
 * @param params.canDrag - False when the menu scrolls internally (or on TV).
 * @param params.drag - Shared values driven by the drag.
 * @param params.scrollGate - Present for a natively scrolling menu: the pan is
 * edge-gated on the inner scroll and composed with its glow tracker.
 * @param params.touchOnly - True for a scroll-only glow tracker: the gesture
 * stays enabled in manual-activation mode (never activates, native scroll wins)
 * and only the touch glow is driven.
 * @returns The gesture to attach over the menu container.
 */
export const createMenuPanGesture = ({
  baseRadius,
  canDrag,
  drag,
  scrollGate,
  touchOnly = false,
}: {
  baseRadius: number
  canDrag: boolean
  drag: MenuDragValues
  scrollGate?: MenuScrollGateValues
  touchOnly?: boolean
}): MenuPanGesture => {
  if (scrollGate) return createMenuScrollPanGesture({ baseRadius, drag, scrollGate })

  const touchPan = createMenuGlowPanGesture(drag)

  // Scrolling menu: manual activation is never claimed, so touches still reach
  // the glow while the native inner scroll owns the drag.
  if (touchOnly) return touchPan.enabled(true).manualActivation(true)

  return touchPan
    .enabled(canDrag)
    .activeOffsetY([-DRAG_OFFSET, DRAG_OFFSET])
    .failOffsetX([-DRAG_OFFSET, DRAG_OFFSET])
    .onStart(() => {
      'worklet'
      drag.dragStart.value = drag.dragY.value
    })
    .onChange(event => {
      'worklet'
      const raw = drag.dragStart.value + event.translationY
      applyMenuDragPath({ baseRadius, drag, raw })
    })
    .onFinalize(() => {
      'worklet'
      // Deterministic single overshoot past rest, then back — no springs.
      runMenuSettle({ baseRadius, drag })
    })
}
