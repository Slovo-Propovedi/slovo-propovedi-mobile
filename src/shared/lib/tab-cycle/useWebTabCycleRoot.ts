import { useEffect, useRef } from 'react'
import { Platform } from 'react-native'
import { createWebTabCycleController } from './webTabCycle.lib'

/**
 * Installs the web visual-scan Tab cycle: Tab past the last control wraps to
 * the page's top cluster lead, the cluster walks naturally to the content, the
 * last cluster control enters a content region through the region-entry
 * contract and the mini-player pill member reaches the tab bar; Shift+Tab
 * before the first control wraps back to the tab bar. The listener runs in the
 * window capture phase so text inputs — react-native-web stops their keydown
 * propagation — still participate in the cycle.
 * @returns Props to spread on the app root view (empty; the listener is global).
 */
export const useWebTabCycleRoot = (): { onKeyDown?: (event: unknown) => void } => {
  const controllerRef = useRef<((event: unknown) => boolean) | null>(null)

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (controllerRef.current === null) controllerRef.current = createWebTabCycleController()
      controllerRef.current(event)
    }

    window.addEventListener('keydown', handleKeyDown, true)

    return () => window.removeEventListener('keydown', handleKeyDown, true)
  }, [])

  return {}
}
