import { type RefObject, useEffect, useRef } from 'react'
import { Platform, type ViewInstance } from 'react-native'
import { applyMenuDragPath } from './applyMenuDragPath'
import { MENU_CORNER_RADIUS, MENU_WHEEL_IDLE_MS } from './menuConstants'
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
 * Web-only mouse wheel over a draggable menu drives the same jelly path as a
 * drag: wheel deltas accumulate into the damped rubber-band (down = pull down,
 * up = pull up) and a deterministic settle runs once the wheel stays idle for
 * `MENU_WHEEL_IDLE_MS`. The listener is non-passive so the wheel is
 * preventDefault'ed and the page behind the menu does not scroll. Scrolling
 * menus (disabled) keep the native wheel; native platforms are no-ops.
 * @param params - Drag shared values, enablement and the menu surface ref.
 * @param params.drag - Shared values driven by the drag.
 * @param params.enabled - True only for a non-scrolling menu on web.
 * @param params.nodeRef - Ref to the menu surface node (DOM element on web).
 */
export const useMenuWheel = ({
  drag,
  enabled,
  nodeRef,
}: {
  drag: MenuDragValues
  enabled: boolean
  nodeRef?: RefObject<null | ViewInstance>
}): void => {
  const idleRef = useRef<null | ReturnType<typeof setTimeout>>(null)

  useEffect(() => {
    const node: unknown = nodeRef?.current
    if (!enabled || Platform.OS !== 'web' || !isWheelHost(node)) return

    let accumulated = 0
    const handleWheel = (event: MenuWheelEvent) => {
      const deltaY = event.deltaY
      if (typeof deltaY !== 'number' || deltaY === 0) return
      event.preventDefault()
      accumulated += normalizeWheelDelta(deltaY, event.deltaMode ?? 0)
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
  }, [drag, enabled, nodeRef])
}
