import { type RefObject, useEffect, useRef } from 'react'
import { Platform, type ViewInstance } from 'react-native'
import { applyMenuDragPath } from './applyMenuDragPath'
import { MENU_CORNER_RADIUS, MENU_WHEEL_IDLE_MS } from './menuConstants'
import { getMenuScrollGateDecision, type MenuScrollValues } from './menuScrollGate'
import { runMenuSettle } from './runMenuSettle'
import { type MenuDragValues } from './useMenuDragValues'

// Wheel `deltaMode` units mapped to pixels: 0 = pixels, 1 = lines (Firefox ~40
// px per line), 2 = pages (~800 px).
const LINE_DELTA_PX = 40
const PAGE_DELTA_PX = 800

interface MenuWheelEvent {
  deltaMode?: number
  deltaY?: number
  preventDefault: () => void
}

interface WheelHost {
  addEventListener: (
    type: 'wheel',
    listener: (event: MenuWheelEvent) => void,
    options: { passive: boolean },
  ) => void
  removeEventListener: (type: 'wheel', listener: (event: MenuWheelEvent) => void) => void
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null

const isWheelHost = (value: unknown): value is WheelHost => {
  if (!isRecord(value)) return false

  return (
    typeof value.addEventListener === 'function' && typeof value.removeEventListener === 'function'
  )
}

const normalizeWheelDelta = (deltaY: number, deltaMode: number): number => {
  if (deltaMode === 1) return deltaY * LINE_DELTA_PX
  if (deltaMode === 2) return deltaY * PAGE_DELTA_PX

  return deltaY
}

/**
 * Web-only mouse wheel over a menu drives the same jelly path as a drag:
 * wheel deltas accumulate into the damped rubber-band and a deterministic
 * settle runs once the wheel stays idle for `MENU_WHEEL_IDLE_MS`. A
 * non-scrolling menu captures every wheel (non-passive listener, preventDefault
 * keeps the page behind still). A scrollable menu leaves in-range wheel travel
 * to the native inner scroll (no preventDefault) and captures only the
 * beyond-edge pull, using the scroll direction as the pull sign (wheel up at
 * the top pulls down, wheel down at the bottom pulls up). Native platforms are
 * no-ops.
 * @param params - Drag shared values, enablement, surface ref and scroll state.
 * @param params.drag - Shared values driven by the drag.
 * @param params.enabled - True while the wheel may drive the menu.
 * @param params.nodeRef - Ref to the menu surface node (DOM element on web).
 * @param params.scroll - Live scroll state for a scrollable menu.
 */
export const useMenuWheel = ({
  drag,
  enabled,
  nodeRef,
  scroll,
}: {
  drag: MenuDragValues
  enabled: boolean
  nodeRef?: RefObject<null | ViewInstance>
  scroll?: { scrollable: boolean } & MenuScrollValues
}): void => {
  const idleRef = useRef<null | ReturnType<typeof setTimeout>>(null)
  const scrollable = scroll?.scrollable ?? false
  const scrollMax = scroll?.scrollMax
  const scrollY = scroll?.scrollY

  useEffect(() => {
    const node: unknown = nodeRef?.current
    if (!enabled || Platform.OS !== 'web' || !isWheelHost(node)) return

    let accumulated = 0
    const handleWheel = (event: MenuWheelEvent) => {
      const deltaY = event.deltaY
      if (typeof deltaY !== 'number' || deltaY === 0) return
      const normalized = normalizeWheelDelta(deltaY, event.deltaMode ?? 0)
      const pull = scrollable ? -normalized : normalized
      if (scrollable) {
        if (!scrollMax || !scrollY) return
        const decision = getMenuScrollGateDecision({
          maxScroll: scrollMax.value,
          scrollY: scrollY.value,
          translationY: pull,
        })
        if (decision !== 'activate') return
      }
      event.preventDefault()
      accumulated += pull
      applyMenuDragPath({ baseRadius: MENU_CORNER_RADIUS, drag, raw: accumulated })
      if (idleRef.current !== null) clearTimeout(idleRef.current)
      idleRef.current = setTimeout(() => {
        idleRef.current = null
        accumulated = 0
        runMenuSettle({ baseRadius: MENU_CORNER_RADIUS, drag })
      }, MENU_WHEEL_IDLE_MS)
    }
    node.addEventListener('wheel', handleWheel, { passive: false })

    return () => {
      node.removeEventListener('wheel', handleWheel)
      if (idleRef.current === null) return
      clearTimeout(idleRef.current)
      idleRef.current = null
      // Closing the menu mid-spin still returns the shared values to rest.
      runMenuSettle({ baseRadius: MENU_CORNER_RADIUS, drag })
    }
  }, [drag, enabled, nodeRef, scrollMax, scrollY, scrollable])
}
