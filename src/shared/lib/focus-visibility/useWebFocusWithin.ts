import { useCallback, useSyncExternalStore } from 'react'
import { Platform } from 'react-native'

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null

const canWatchDocument = (): boolean =>
  Platform.OS === 'web' &&
  typeof document !== 'undefined' &&
  typeof document.addEventListener === 'function'

const isElementWithin = (activeElement: unknown, selector: string): boolean => {
  if (!isRecord(activeElement) || typeof activeElement.closest !== 'function') return false

  return activeElement.closest(selector) !== null
}

const readFocusWithin = (selector: string): boolean => {
  if (!canWatchDocument()) return false

  return isElementWithin(document.activeElement, selector)
}

const subscribeFocusWithin = (onChange: () => void): (() => void) => {
  if (!canWatchDocument()) return () => {}
  document.addEventListener('focusin', onChange)
  document.addEventListener('focusout', onChange)

  return () => {
    document.removeEventListener('focusin', onChange)
    document.removeEventListener('focusout', onChange)
  }
}

/**
 * Whether DOM focus currently sits inside the first element matching a web
 * selector. Subscribes to document `focusin`/`focusout` so the value follows
 * real browser focus, and stays false off web or before the document exists.
 * @param selector - CSS selector of the focus region.
 * @returns True while the active element is inside the region.
 */
export const useWebFocusWithin = (selector: string): boolean => {
  const subscribe = useCallback((onChange: () => void) => subscribeFocusWithin(onChange), [])
  const getSnapshot = useCallback(() => readFocusWithin(selector), [selector])

  return useSyncExternalStore(subscribe, getSnapshot)
}
