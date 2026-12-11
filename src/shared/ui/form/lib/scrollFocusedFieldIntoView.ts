import { type MutableRefObject } from 'react'
import {
  Dimensions,
  type FocusEvent,
  Keyboard,
  Platform,
  type ScrollViewInstance,
  UIManager,
} from 'react-native'

// Отступ от клавиатуры, когда поле поднимают в видимую область.
const KEYBOARD_SCROLL_OFFSET = 16

interface ScrollFieldDeps {
  keyboardHeightRef: MutableRefObject<number>
  offsetRef: MutableRefObject<number>
  /** Cancel handle of the current pending keyboard wait; also called on unmount. */
  pendingCancelRef: MutableRefObject<(() => void) | null>
  scrollRef: MutableRefObject<null | ScrollViewInstance>
}

const measureInWindow = (handle: number) =>
  new Promise<{ height: number; y: number }>(resolve => {
    UIManager.measureInWindow(handle, (_x, y, _width, height) => resolve({ height, y }))
  })

const scrollAboveKeyboard = async (
  handle: number,
  keyboardHeight: number,
  { offsetRef, scrollRef }: ScrollFieldDeps,
) => {
  const scroll = scrollRef.current
  if (scroll === null || keyboardHeight <= 0) return

  const field = await measureInWindow(handle)
  const visibleBottom = Dimensions.get('window').height - keyboardHeight - KEYBOARD_SCROLL_OFFSET
  // A dead native handle measures as undefined, which poisons the sum into NaN.
  const overlap = field.y + field.height - visibleBottom
  if (!Number.isFinite(overlap) || overlap <= 0) return

  scroll.scrollTo({ animated: true, y: offsetRef.current + overlap })
}

/**
 * Scrolls a focused field above the on-screen keyboard. IOS keeps RN's native
 * responder (it follows the keyboard animation itself); Android has no window
 * resize in edge-to-edge, so the field is measured against the reported keyboard
 * height and scrolled manually. When focus arrives before the keyboard opens,
 * the scroll waits for the first show event; a new focus cancels the previous
 * wait and unmount cancels the last one through `pendingCancelRef`.
 * @param event - Focus event carrying the field's native handle.
 * @param deps - Current keyboard height, scroll offset, pending-wait cancel
 * handle and scroll view ref.
 */
export const scrollFocusedFieldIntoView = (event: FocusEvent, deps: ScrollFieldDeps) => {
  if (Platform.OS === 'web') return

  const handle = event.target
  const scroll = deps.scrollRef.current
  if (typeof handle !== 'number' || scroll === null) return

  // A new focus supersedes the previous wait for the keyboard.
  deps.pendingCancelRef.current?.()
  deps.pendingCancelRef.current = null

  if (
    Platform.OS === 'ios' &&
    typeof scroll.scrollResponderScrollNativeHandleToKeyboard === 'function'
  ) {
    scroll.scrollResponderScrollNativeHandleToKeyboard(handle, KEYBOARD_SCROLL_OFFSET, true)
    return
  }

  if (deps.keyboardHeightRef.current > 0) {
    void scrollAboveKeyboard(handle, deps.keyboardHeightRef.current, deps)
    return
  }

  const subscription = Keyboard.addListener('keyboardDidShow', showEvent => {
    subscription.remove()
    deps.keyboardHeightRef.current = showEvent.endCoordinates.height
    void scrollAboveKeyboard(handle, showEvent.endCoordinates.height, deps)
  })
  deps.pendingCancelRef.current = () => subscription.remove()
}
