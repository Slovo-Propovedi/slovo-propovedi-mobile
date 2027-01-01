import { type RefObject, useEffect } from 'react'
import { Platform, type ViewInstance } from 'react-native'
import { withTiming } from 'react-native-reanimated'
import { MENU_TOUCH_GLOW_FADE_IN_MS, MENU_TOUCH_GLOW_FADE_OUT_MS } from './menuConstants'
import { type MenuDragValues } from './useMenuDragValues'

interface PointerGlowEvent {
  clientX?: number
  clientY?: number
  pointerId?: number
}

interface PointerGlowHost {
  addEventListener: (type: string, listener: (event: PointerGlowEvent) => void) => void
  getBoundingClientRect?: () => { left: number; top: number }
  removeEventListener: (type: string, listener: (event: PointerGlowEvent) => void) => void
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null

const isPointerGlowHost = (value: unknown): value is PointerGlowHost => {
  if (!isRecord(value)) return false

  return (
    typeof value.addEventListener === 'function' && typeof value.removeEventListener === 'function'
  )
}

/**
 * Web-only touch/mouse glow fallback for menus whose RNGH pan is disabled
 * (scrollable menus keep native scroll): a disabled gesture receives no
 * touches, so the surface DOM node tracks press + move itself and drives the
 * same glow shared values (touch/mouse move while pressed shows the glow).
 * Enabled menus use the pan's raw touch handlers; native is a no-op.
 * @param params - Drag shared values, enablement and the menu surface ref.
 * @param params.drag - Shared values driven by the glow.
 * @param params.enabled - True only for a scrolling menu on web.
 * @param params.nodeRef - Ref to the menu surface node (DOM element on web).
 */
export const useMenuPointerGlow = ({
  drag,
  enabled,
  nodeRef,
}: {
  drag: MenuDragValues
  enabled: boolean
  nodeRef?: RefObject<null | ViewInstance>
}): void => {
  useEffect(() => {
    const node: unknown = nodeRef?.current
    if (!enabled || Platform.OS !== 'web' || !isPointerGlowHost(node)) return
    const host = node
    let activePointer: null | number = null

    const place = (event: PointerGlowEvent) => {
      const rect = host.getBoundingClientRect?.() ?? { left: 0, top: 0 }
      drag.glowX.value = (event.clientX ?? 0) - rect.left
      drag.glowY.value = (event.clientY ?? 0) - rect.top
    }
    const handleDown = (event: PointerGlowEvent) => {
      if (activePointer !== null) return
      activePointer = event.pointerId ?? 0
      place(event)
      drag.glowOpacity.value = withTiming(1, { duration: MENU_TOUCH_GLOW_FADE_IN_MS })
    }
    const handleMove = (event: PointerGlowEvent) => {
      if (activePointer === null) return
      if (event.pointerId !== undefined && event.pointerId !== activePointer) return
      place(event)
    }
    const handleEnd = (event: PointerGlowEvent) => {
      if (activePointer === null) return
      if (event.pointerId !== undefined && event.pointerId !== activePointer) return
      activePointer = null
      drag.glowOpacity.value = withTiming(0, { duration: MENU_TOUCH_GLOW_FADE_OUT_MS })
    }

    host.addEventListener('pointerdown', handleDown)
    host.addEventListener('pointermove', handleMove)
    host.addEventListener('pointerup', handleEnd)
    host.addEventListener('pointercancel', handleEnd)

    return () => {
      host.removeEventListener('pointerdown', handleDown)
      host.removeEventListener('pointermove', handleMove)
      host.removeEventListener('pointerup', handleEnd)
      host.removeEventListener('pointercancel', handleEnd)
      activePointer = null
    }
  }, [drag, enabled, nodeRef])
}
