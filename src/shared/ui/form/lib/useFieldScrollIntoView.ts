import { type MutableRefObject, useCallback, useEffect, useRef } from 'react'
import { type FocusEvent, type ScrollViewInstance } from 'react-native'
import { scrollFocusedFieldIntoView } from './scrollFocusedFieldIntoView'

/**
 * Wires focus scrolling inside a form scroll view: owns the current scroll
 * offset and the pending keyboard wait, so the focus handler stays stable and
 * unmount releases a wait still in flight.
 * @param keyboardHeightRef - Current on-screen keyboard height.
 * @param scrollRef - Ref to the form's scroll view.
 */
export const useFieldScrollIntoView = (
  keyboardHeightRef: MutableRefObject<number>,
  scrollRef: MutableRefObject<null | ScrollViewInstance>,
) => {
  const offsetRef = useRef(0)
  const pendingCancelRef = useRef<(() => void) | null>(null)

  useEffect(
    () => () => {
      pendingCancelRef.current?.()
      pendingCancelRef.current = null
    },
    [],
  )

  const scrollFieldIntoView = useCallback(
    (event: FocusEvent) =>
      scrollFocusedFieldIntoView(event, {
        keyboardHeightRef,
        offsetRef,
        pendingCancelRef,
        scrollRef,
      }),
    [keyboardHeightRef, scrollRef],
  )

  return { offsetRef, scrollFieldIntoView }
}
