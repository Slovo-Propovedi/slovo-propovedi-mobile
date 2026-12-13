import { useEffect, useRef } from 'react'

/**
 * Marks the focus landing that follows a backward exit as ignorable. Shift+Tab
 * drops focus onto the entry stop right after the keydown, in the same task: the
 * landing must not reopen the list, while a later deliberate focus is a fresh
 * entry. The flag releases once the current task ends.
 */
export const useEntryFocusSuppression = () => {
  const isSuppressedRef = useRef(false)
  const releaseTimerRef = useRef<null | ReturnType<typeof setTimeout>>(null)

  useEffect(
    () => () => {
      if (releaseTimerRef.current !== null) clearTimeout(releaseTimerRef.current)
    },
    [],
  )

  const suppressNextEntryFocus = () => {
    isSuppressedRef.current = true
    if (releaseTimerRef.current !== null) clearTimeout(releaseTimerRef.current)
    releaseTimerRef.current = setTimeout(() => {
      isSuppressedRef.current = false
      releaseTimerRef.current = null
    }, 0)
  }

  /** Consumes the shift+Tab suppression: true means the focus landing stays out. */
  const consumeEntryFocusSuppression = () => {
    if (!isSuppressedRef.current) return false
    isSuppressedRef.current = false

    return true
  }

  return { consumeEntryFocusSuppression, suppressNextEntryFocus }
}
