import { useCallback, useRef } from 'react'
import { type TVRemoteEvent } from 'react-native'
import { useTVKeyEvents } from '../../lib/tv/useTVKeyEvents'
import { MENU_CORNER_RADIUS, MENU_TV_PULSE_THROTTLE_MS } from './menuConstants'
import { pulseMenuJelly } from './pulseMenuJelly'
import { type MenuDragValues } from './useMenuDragValues'

// ReactAndroidHWInputDeviceHelper encodes a remote key as an Android KeyEvent
// action: ACTION_DOWN 0, ACTION_UP 1. A plain arrow tap arrives on key-up.
const KEY_ACTION_UP = 1

const PULSE_DIRECTION_BY_EVENT_TYPE: Record<string, 'down' | 'up' | undefined> = {
  down: 'down',
  longDown: 'down',
  longUp: 'up',
  up: 'up',
}

/**
 * TV D-pad jelly pulse: a remote Up/Down release pulses the menu in the key
 * direction. Row focus on TV lives in the native FocusFinder (not JS), so the
 * edge cannot be detected here; every Up/Down pulses, throttled to one pulse
 * per `MENU_TV_PULSE_THROTTLE_MS`.
 * @param params - Drag shared values and enablement.
 * @param params.drag - Shared values driven by the pulse.
 * @param params.enabled - True only for an open non-scrolling menu on TV.
 */
export const useMenuTvPulse = ({
  drag,
  enabled,
}: {
  drag: MenuDragValues
  enabled: boolean
}): void => {
  const lastPulseAtRef = useRef(0)
  const handleTVEvent = useCallback(
    (event: TVRemoteEvent) => {
      if (!enabled) return
      if (Number(event.eventKeyAction) !== KEY_ACTION_UP) return
      const direction = PULSE_DIRECTION_BY_EVENT_TYPE[event.eventType]
      if (direction === undefined) return
      const now = Date.now()
      if (now - lastPulseAtRef.current < MENU_TV_PULSE_THROTTLE_MS) return
      lastPulseAtRef.current = now
      // shortcut: TV pulses on every Up/Down (throttled), not per menu edge —
      // revisit when JS-side row focus tracking exists on TV.
      pulseMenuJelly({ baseRadius: MENU_CORNER_RADIUS, direction, drag })
    },
    [drag, enabled],
  )

  useTVKeyEvents(handleTVEvent)
}
