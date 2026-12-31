import { useEffect, useRef, useState } from 'react'

export type MenuPresencePhase = 'closing' | 'open' | null

/**
 * Presence phase of one dropdown: `open` while visible, `closing` during the
 * exit animation, `null` once unmounted. While closing every close trigger
 * (backdrop, web Escape, hardware/Modal back, a repeated onClose) is ignored:
 * no second animation start, no re-open. The exit starts once and reports back
 * through `startClose`'s done callback.
 * @param params - Visibility prop, consumer onClose and the close starter.
 * @param params.onClose - Consumer close callback invoked by guarded triggers.
 * @param params.startClose - Starts the exit (instant on TV); calls done at the end.
 * @param params.visible - Whether the menu should be open.
 * @returns The open flag, lifecycle phase and the guarded close trigger.
 */
export const useMenuPresence = ({
  onClose,
  startClose,
  visible,
}: {
  onClose: () => void
  startClose: (done: () => void) => void
  visible: boolean
}) => {
  const [phase, setPhase] = useState<MenuPresencePhase>(visible ? 'open' : null)
  const [prevVisible, setPrevVisible] = useState(visible)
  const closeStartedRef = useRef(false)

  // Adopt visibility changes during render (React-documented derived state):
  // a previously open menu enters `closing` when it hides; a repeated hide
  // while already closing is a no-op.
  if (visible !== prevVisible) {
    setPrevVisible(visible)
    if (visible) setPhase('open')
    else setPhase(current => (current === 'open' ? 'closing' : current))
  }

  useEffect(() => {
    if (phase !== 'closing') {
      closeStartedRef.current = false
      return
    }
    if (closeStartedRef.current) return
    closeStartedRef.current = true
    startClose(() => setPhase(null))
  }, [phase, startClose])

  const requestClose = () => {
    if (phase !== 'open') return
    onClose()
  }

  return { isOpen: phase === 'open', phase, requestClose }
}
