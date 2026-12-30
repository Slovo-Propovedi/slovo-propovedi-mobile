import { type MutableRefObject, type RefObject, useCallback, useEffect, useRef } from 'react'
import { type FocusEvent, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native'
import { type FocusScrollContainer, scrollToField } from './focusScrollContainer'
import { scrollFocusedFieldIntoView } from './scrollFocusedFieldIntoView'

/**
 * Wires focus scrolling inside a scroll container: owns the current scroll
 * offset, the pending keyboard wait and the queued target offset, so the focus
 * and content-resize handlers stay stable and unmount releases a wait still in
 * flight.
 * @param keyboardTopRef - Current on-screen keyboard top edge.
 * @param scrollRef - Ref to the scroll container.
 */
export const useFieldScrollIntoView = <T extends FocusScrollContainer>(
  keyboardTopRef: MutableRefObject<number>,
  scrollRef: RefObject<null | T>,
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
        keyboardTopRef,
        offsetRef,
        pendingCancelRef,
        pendingScrollRef,
        scrollRef,
      }),
    [keyboardTopRef, scrollRef],
  )

  const handleScroll = useCallback((event: NativeSyntheticEvent<NativeScrollEvent>) => {
    offsetRef.current = event.nativeEvent.contentOffset.y
  }, [])

  // The queued target is applied only after the keyboard padding has grown the
  // scroll content: an earlier scroll would clamp to the old scroll range.
  const handleContentSizeChange = useCallback(
    (_contentWidth: number, _contentHeight: number) => {
      const targetY = pendingScrollRef.current
      if (targetY === null) return

      pendingScrollRef.current = null
      const scroll = scrollRef.current
      if (scroll === null) return

      scrollToField(scroll, targetY)
    },
    [scrollRef],
  )

  return { handleContentSizeChange, handleScroll, offsetRef, scrollFieldIntoView }
}
