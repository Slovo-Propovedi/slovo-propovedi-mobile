import { type MutableRefObject, useCallback, useEffect, useRef } from 'react'
import { type FocusEvent, type ScrollViewInstance } from 'react-native'
import { scrollFocusedFieldIntoView } from './scrollFocusedFieldIntoView'

/**
 * Wires focus scrolling inside a form scroll view: owns the current scroll
 * offset, the pending keyboard wait and the queued target offset, so the focus
 * and content-resize handlers stay stable and unmount releases a wait still in
 * flight.
 * @param keyboardHeightRef - Current on-screen keyboard height.
 * @param scrollRef - Ref to the form's scroll view.
 */
export const useFieldScrollIntoView = (
  keyboardHeightRef: MutableRefObject<number>,
  scrollRef: MutableRefObject<null | ScrollViewInstance>,
) => {
  const offsetRef = useRef(0)
  const pendingCancelRef = useRef<(() => void) | null>(null)
  const pendingScrollRef = useRef<null | number>(null)

  useEffect(
    () => () => {
      pendingCancelRef.current?.()
      pendingCancelRef.current = null
      pendingScrollRef.current = null
    },
    [],
  )

  const scrollFieldIntoView = useCallback(
    (event: FocusEvent) =>
      scrollFocusedFieldIntoView(event, {
        keyboardHeightRef,
        offsetRef,
        pendingCancelRef,
        pendingScrollRef,
        scrollRef,
      }),
    [keyboardHeightRef, scrollRef],
  )

  // The queued target is applied only after the keyboard padding has grown the
  // scroll content: an earlier scroll would clamp to the old scroll range.
  const handleContentSizeChange = useCallback(
    (_contentWidth: number, _contentHeight: number) => {
      const targetY = pendingScrollRef.current
      if (targetY === null) return

      pendingScrollRef.current = null
      scrollRef.current?.scrollTo({ animated: true, y: targetY })
    },
    [scrollRef],
  )

  return { handleContentSizeChange, offsetRef, scrollFieldIntoView }
}
