import { type RefObject } from 'react'
import { type FocusScrollContainer } from './focusScrollContainer'
import { useFieldScrollIntoView } from './useFieldScrollIntoView'
import { useKeyboardTopRef } from './useKeyboardTopRef'

/**
 * Keyboard focus-scroll wiring for a plain screen scroll container (a
 * `ScrollView` or a `FlatList`): spread `listProps` on the container and hand
 * `scrollFieldIntoView` to each text field's `onFocus` (directly or through
 * `FormFieldScrollProvider`). The container needs a `KeyboardInsetPadding`
 * (wrapper or list footer) so the queued scroll above the keyboard has range to
 * move into. A `DraggableFlatList` swallows `onScroll` and feeds the offset
 * through `onScrollOffsetChange` — it keeps `offsetRef` in sync from there.
 * @param scrollRef - Ref of the scroll container.
 */
export const useKeyboardFieldScroll = <T extends FocusScrollContainer>(
  scrollRef: RefObject<null | T>,
) => {
  const keyboardTopRef = useKeyboardTopRef()
  const { handleContentSizeChange, handleScroll, offsetRef, scrollFieldIntoView } =
    useFieldScrollIntoView(keyboardTopRef, scrollRef)

  return {
    listProps: {
      onContentSizeChange: handleContentSizeChange,
      onScroll: handleScroll,
      scrollEventThrottle: 16,
    },
    offsetRef,
    scrollFieldIntoView,
  }
}
