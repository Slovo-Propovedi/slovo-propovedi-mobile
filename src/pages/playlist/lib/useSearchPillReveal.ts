import { useCallback, useEffect, useRef } from 'react'
import { SEARCH_PILL_REVEAL_DELAY_MS } from './searchPillStretch'

interface SearchPillReveal {
  /** Removes a pending flip; the collapse path also hides an already visible pill. */
  cancelReveal: () => void
  /** Starts the fixed pause before the binary reveal; a no-op while pending. */
  revealAfterDelay: () => void
}

/**
 * Owns the JS-side reveal timer for the in-flow search pill. The threshold only
 * commits the decision on the UI thread; the visible flip lands after a short
 * fixed pause, and a request while one is already pending is ignored, so a
 * fast repeated pull cannot stack timers. Unmounting drops a pending flip.
 * @param setVisible - React state setter for the revealed flag.
 * @returns Stable callbacks safe to hand to `scheduleOnRN` from worklets.
 */
export const useSearchPillReveal = (setVisible: (isVisible: boolean) => void): SearchPillReveal => {
  const timerRef = useRef<null | ReturnType<typeof setTimeout>>(null)

  const cancelReveal = useCallback(() => {
    if (timerRef.current === null) return
    clearTimeout(timerRef.current)
    timerRef.current = null
  }, [])

  const revealAfterDelay = useCallback(() => {
    if (timerRef.current !== null) return

    timerRef.current = setTimeout(() => {
      timerRef.current = null
      setVisible(true)
    }, SEARCH_PILL_REVEAL_DELAY_MS)
  }, [setVisible])

  useEffect(() => cancelReveal, [cancelReveal])

  return { cancelReveal, revealAfterDelay }
}
