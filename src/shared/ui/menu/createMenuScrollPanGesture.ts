import { Gesture } from 'react-native-gesture-handler'
import { applyMenuDragPath } from './applyMenuDragPath'
import { createMenuGlowPanGesture } from './createMenuGlowPanGesture'
import { getMenuScrollGateDecision, type MenuScrollGateValues } from './menuScrollGate'
import { runMenuSettle } from './runMenuSettle'
import { type MenuDragValues } from './useMenuDragValues'

/**
 * Edge-gated pan of a natively scrolling menu plus its glow tracker: the inner
 * ScrollView scrolls while the gate fails the pan on the first in-range
 * movement, and the pan activates only when the scroll sits at an edge and the
 * finger keeps pulling past it. Once active it runs the same two-layer
 * rubber-band drag path as a non-scrolling menu and settles on release. The
 * glow rides its own never-claiming pan so it keeps following the finger after
 * the gate fails and the native scroll takes over.
 * @param params - Resting radius, drag shared values and live scroll channel.
 * @param params.baseRadius - Resting corner radius of the menu.
 * @param params.drag - Shared values driven by the drag.
 * @param params.scrollGate - Live scroll position/range and gate scratch values.
 * @returns Composed gesture of the edge-gated pan and the glow tracker.
 */
export const createMenuScrollPanGesture = ({
  baseRadius,
  drag,
  scrollGate,
}: {
  baseRadius: number
  drag: MenuDragValues
  scrollGate: MenuScrollGateValues
}): ReturnType<typeof Gesture.Simultaneous> => {
  const edgePan = Gesture.Pan()
    .enabled(true)
    .manualActivation(true)
    .onTouchesDown(event => {
      'worklet'
      if (event.numberOfTouches !== undefined && event.numberOfTouches > 1) return
      scrollGate.gateResolved.value = false
      scrollGate.touchStartY.value = event.changedTouches[0]?.y ?? event.allTouches[0]?.y ?? 0
    })
    .onTouchesMove((event, stateManager) => {
      'worklet'
      if (scrollGate.gateResolved.value) return
      const touch = event.changedTouches[0] ?? event.allTouches[0]
      if (!touch) return
      const decision = getMenuScrollGateDecision({
        maxScroll: scrollGate.scrollMax.value,
        scrollY: scrollGate.scrollY.value,
        translationY: touch.y - scrollGate.touchStartY.value,
      })
      scrollGate.gateResolved.value = true
      if (decision === 'activate') stateManager.activate()
      else stateManager.fail()
    })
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
      scrollGate.gateResolved.value = false
      runMenuSettle({ baseRadius, drag })
    })

  return Gesture.Simultaneous(edgePan, createMenuGlowPanGesture(drag))
}
