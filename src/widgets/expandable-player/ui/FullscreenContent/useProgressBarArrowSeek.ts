import { useAtom } from '@reatom/npm-react'
import { useCallback, useEffect, useRef } from 'react'
import { Platform, type TVRemoteEvent, useTVEventHandler } from 'react-native'
import { isPlayerExpandedAtom } from 'entities/player'
import { type SeekDirection } from './keyboardTargetGuards'

const KEY_ACTION_DOWN = 0
const KEY_ACTION_UP = 1
const HOLD_DELAY_MS = 500

const DIRECTIONS_BY_EVENT_TYPE: Record<string, SeekDirection> = {
  left: 'backward',
  longLeft: 'backward',
  longRight: 'forward',
  right: 'forward',
}

const LONG_PRESS_EVENT_TYPES = new Set(['longLeft', 'longRight'])

// react-native-web ships no TV event emitter; there the subscription is a no-op.
// The identity is fixed per bundle, so hook order stays stable.
const useTVKeyEvents: typeof useTVEventHandler =
  typeof useTVEventHandler === 'function' ? useTVEventHandler : () => {}

interface ArrowSeekParams {
  enabled: boolean
  startSeek: (direction: SeekDirection) => void
  stopSeek: () => void
  tapSeek: (direction: SeekDirection) => void
}

/**
 * D-pad arrow seek for the focused fullscreen progress bar.
 *
 * Android's `ReactAndroidHWInputDeviceHelper` only emits plain directions on
 * key-UP while `enableKeyDownEvents` is off (the default): a short tap arrives
 * as `left`/`right` with `eventKeyAction` 1, and a held key arrives as
 * `longLeft`/`longRight` (key-down 0 once the OS long-press threshold passes,
 * then key-up 1). The web semantics — tap ±10 s, then an accelerating hold
 * after `HOLD_DELAY_MS` — map onto both encodings: plain down/up when key-down
 * events are enabled, the OS long-press pair otherwise.
 * @param params - Focus gate plus the seek engine shared with the keyboard hook.
 * @param params.enabled - Whether the progress bar currently holds focus.
 * @param params.startSeek - Starts the accelerating continuous seek.
 * @param params.stopSeek - Stops the continuous seek.
 * @param params.tapSeek - Applies a single ±10 s step.
 */
export const useProgressBarArrowSeek = (params: ArrowSeekParams) => {
  const { enabled, startSeek, stopSeek, tapSeek } = params
  const [expanded] = useAtom(isPlayerExpandedAtom)
  const isActive = Platform.OS === 'android' && expanded && enabled
  const isActiveRef = useRef(isActive)
  const handlersRef = useRef(params)
  const activeDirectionRef = useRef<null | SeekDirection>(null)
  const holdTimeoutRef = useRef<null | ReturnType<typeof setTimeout>>(null)

  useEffect(() => {
    isActiveRef.current = isActive
    handlersRef.current = { enabled, startSeek, stopSeek, tapSeek }
  })

  const resetHold = useCallback(() => {
    if (holdTimeoutRef.current) {
      clearTimeout(holdTimeoutRef.current)
      holdTimeoutRef.current = null
    }
    activeDirectionRef.current = null
    handlersRef.current.stopSeek()
  }, [])

  const handleTVEvent = useCallback(
    (event: TVRemoteEvent) => {
      if (!isActiveRef.current) return
      const direction = DIRECTIONS_BY_EVENT_TYPE[event.eventType]
      if (!direction) return
      // RN's public type claims a string action, but the TV emitter delivers the
      // Android KeyEvent action int: ACTION_DOWN 0, ACTION_UP 1.
      const action = Number(event.eventKeyAction)
      if (action !== KEY_ACTION_DOWN && action !== KEY_ACTION_UP) return

      const handlers = handlersRef.current

      if (LONG_PRESS_EVENT_TYPES.has(event.eventType)) {
        if (action === KEY_ACTION_DOWN) {
          resetHold()
          activeDirectionRef.current = direction
          handlers.startSeek(direction)
          return
        }
        if (activeDirectionRef.current === direction) resetHold()
        return
      }

      if (action === KEY_ACTION_DOWN) {
        // OS auto-repeat repeats the down: the tap belongs to the gesture start.
        if (activeDirectionRef.current === direction) return
        if (activeDirectionRef.current !== null) resetHold()
        activeDirectionRef.current = direction
        handlers.tapSeek(direction)
        holdTimeoutRef.current = setTimeout(() => handlers.startSeek(direction), HOLD_DELAY_MS)
        return
      }

      // A held gesture ends on its key-up; a plain release with no key-down was
      // a tap (the default encoding, see the header).
      if (activeDirectionRef.current === direction) {
        resetHold()
        return
      }
      handlers.tapSeek(direction)
    },
    [resetHold],
  )

  useTVKeyEvents(handleTVEvent)

  useEffect(() => {
    if (!isActive) return
    return () => {
      if (activeDirectionRef.current === null) return
      resetHold()
    }
  }, [isActive, resetHold])
}
