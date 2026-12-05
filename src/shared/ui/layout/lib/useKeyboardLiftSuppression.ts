import { useEffect } from 'react'
import { setKeyboardLiftSuppressed } from './keyboardLiftSuppression'

/**
 * Holds a keyboard-lift suppression claim while the calling surface is active
 * and releases it on deactivation or unmount. A surface that owns a typing
 * field (the search route, the playlist search pill) uses this so the bottom
 * chrome stays parked under the keyboard while the user types.
 * @param owner - Surface id; one surface's claim never clears another's.
 * @param isActive - Whether this surface currently needs the suppression.
 */
export const useKeyboardLiftSuppression = (owner: string, isActive: boolean) => {
  useEffect(() => {
    setKeyboardLiftSuppressed(isActive, owner)

    return () => setKeyboardLiftSuppressed(false, owner)
  }, [isActive, owner])
}
