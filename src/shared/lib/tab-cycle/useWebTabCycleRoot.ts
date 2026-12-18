import { useEffect, useRef } from 'react'
import { Platform } from 'react-native'
import { createWebTabCycleController } from './webTabCycle.lib'

/**
 * Installs the web natural Tab cycle: Tab past the last control wraps through
 * the page's top-right target to the page top, and Shift+Tab before the first
 * control wraps to that same target. Wide two-chrome pages follow the visual
 * canonical order instead. The listener runs in the window capture phase so
 * text inputs — react-native-web stops their keydown propagation — still
 * participate in the cycle.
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
