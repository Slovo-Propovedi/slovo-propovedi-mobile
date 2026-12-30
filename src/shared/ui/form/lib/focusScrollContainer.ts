import { type FocusEvent, type ScrollResponderType } from 'react-native'

// Отступ от клавиатуры, когда поле поднимают в видимую область.
export const KEYBOARD_SCROLL_OFFSET = 16

/**
 * Imperative scroll surface the focus scroll drives. A `ScrollView` satisfies
 * it through `scrollTo` (and its native iOS handle responder), a `FlatList`
 * through `scrollToOffset` and its inner ScrollView responder
 * (`getScrollResponder`).
 */
export interface FocusScrollContainer {
  /** FlatList exposes its inner ScrollView responder here (iOS native path). */
  getScrollResponder?: () => null | ScrollResponderType | undefined
  /** IOS ScrollView responder: scrolls a native node handle above the keyboard. */
  scrollResponderScrollNativeHandleToKeyboard?: (
    nodeHandle: number,
    additionalOffset?: number,
    preventNegativeScrollOffset?: boolean,
  ) => void
  /** ScrollView: scrolls to a y offset. */
  scrollTo?: (options: { animated?: boolean; y?: number }) => void
  /** FlatList: scrolls to a y offset. */
  scrollToOffset?: (options: { animated?: boolean; offset: number }) => void
}

/**
 * Scrolls the container to a y offset, whichever imperative method it exposes
 * (ScrollView `scrollTo` / FlatList `scrollToOffset`).
 * @param scroll - The scroll container.
 * @param y - Target vertical offset.
 */
export const scrollToField = (scroll: FocusScrollContainer, y: number) => {
  if (typeof scroll.scrollTo === 'function') {
    scroll.scrollTo({ animated: true, y })
    return
  }

  if (typeof scroll.scrollToOffset === 'function')
    scroll.scrollToOffset({ animated: true, offset: y })
}

/**
 * Resolves the object that owns the iOS native-handle keyboard scroll: the
 * container itself or, for a FlatList, its inner ScrollView responder.
 * @param scroll - The scroll container.
 */
export const resolveNativeHandleScroller = (
  scroll: FocusScrollContainer,
): FocusScrollContainer | null | ScrollResponderType => {
  if (typeof scroll.scrollResponderScrollNativeHandleToKeyboard === 'function') return scroll

  const responder = scroll.getScrollResponder?.()

  return responder && typeof responder.scrollResponderScrollNativeHandleToKeyboard === 'function'
    ? responder
    : null
}

/**
 * Resolves the focused field's native tag. The New Architecture delivers a
 * host instance as `event.target` and keeps the tag in `nativeEvent.target`;
 * Paper (and tests) put the tag directly on `event.target`.
 * @param event - Focus event from the field.
 */
export const resolveFieldHandle = (event: FocusEvent): null | number => {
  if (typeof event.target === 'number') return event.target

  const nativeTarget: unknown = event.nativeEvent?.target

  return typeof nativeTarget === 'number' ? nativeTarget : null
}
