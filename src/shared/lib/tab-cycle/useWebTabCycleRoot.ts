import { useCallback, useRef } from 'react'
import { Platform } from 'react-native'
import { createWebTabCycleController } from './webTabCycle.lib'

/**
 * Root keydown props of the web natural Tab cycle: Tab past the last control
 * wraps through the page's top-right target to the page top, and Shift+Tab
 * before the first control wraps to that same target.
 * @returns Props to spread on the app root view (web only).
 */
export const useWebTabCycleRoot = (): { onKeyDown?: (event: unknown) => void } => {
  const controllerRef = useRef<((event: unknown) => boolean) | null>(null)
  const handleKeyDown = useCallback((event: unknown) => {
    if (Platform.OS !== 'web') return
    if (controllerRef.current === null) controllerRef.current = createWebTabCycleController()
    controllerRef.current(event)
  }, [])

  if (Platform.OS !== 'web') return {}

  return { onKeyDown: handleKeyDown }
}
