import { useEffect } from 'react'

const isDefaultPrevented = (event: unknown): boolean => {
  if (typeof event !== 'object' || event === null) return false

  return Reflect.get(event, 'defaultPrevented') === true
}

/**
 * Routes keydown events from sibling member roots (outside the group's DOM
 * container) to the group handler on web. Events already consumed by the
 * container handler are skipped.
 * @param handleKeyDown - Group keydown handler.
 */
export const useArrowGroupDocumentKeys = (handleKeyDown: (event: unknown) => void): void => {
  useEffect(() => {
    if (typeof document === 'undefined') return
    if (typeof document.addEventListener !== 'function') return
    const listener = (event: unknown) => {
      if (isDefaultPrevented(event)) return
      handleKeyDown(event)
    }
    document.addEventListener('keydown', listener)

    return () => {
      document.removeEventListener('keydown', listener)
    }
  }, [handleKeyDown])
}
