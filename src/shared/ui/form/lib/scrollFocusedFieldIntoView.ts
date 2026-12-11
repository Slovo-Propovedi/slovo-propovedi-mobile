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
  /** Target scroll offset computed when the keyboard opened; consumed on the next content resize. */
  pendingScrollRef: MutableRefObject<null | number>
  scrollRef: MutableRefObject<null | ScrollViewInstance>
}

const measureInWindow = (handle: number) =>
  new Promise<{ height: number; y: number }>(resolve => {
    UIManager.measureInWindow(handle, (_x, y, _width, height) => resolve({ height, y }))
  })

const computeTargetY = async (
  handle: number,
  keyboardHeight: number,
  { offsetRef, scrollRef }: ScrollFieldDeps,
) => {
  if (scrollRef.current === null || keyboardHeight <= 0) return null

  const field = await measureInWindow(handle)
  const visibleBottom = Dimensions.get('window').height - keyboardHeight - KEYBOARD_SCROLL_OFFSET
  // A dead native handle measures as undefined, which poisons the sum into NaN.
  const overlap = field.y + field.height - visibleBottom
  if (!Number.isFinite(overlap) || overlap <= 0) return null

  return offsetRef.current + overlap
}

const scrollAboveKeyboard = async (
  handle: number,
  keyboardHeight: number,
  deps: ScrollFieldDeps,
) => {
  const targetY = await computeTargetY(handle, keyboardHeight, deps)
  if (targetY === null) return

  deps.scrollRef.current?.scrollTo({ animated: true, y: targetY })
}

const queueScrollAboveKeyboard = async (
  handle: number,
  keyboardHeight: number,
  deps: ScrollFieldDeps,
) => {
  const targetY = await computeTargetY(handle, keyboardHeight, deps)
  if (targetY !== null) deps.pendingScrollRef.current = targetY
}

const waitForKeyboard = (handle: number, deps: ScrollFieldDeps) => {
  const cancel = () => {
    showSubscription.remove()
    hideSubscription.remove()
    deps.pendingScrollRef.current = null
  }
  const showSubscription = Keyboard.addListener('keyboardDidShow', event => {
    showSubscription.remove()
    deps.keyboardHeightRef.current = event.endCoordinates.height
    void queueScrollAboveKeyboard(handle, event.endCoordinates.height, deps)
  })
  // A keyboard hidden before its padding is laid out must drop the wait.
  const hideSubscription = Keyboard.addListener('keyboardDidHide', cancel)

  deps.pendingCancelRef.current = cancel
}

/**
 * Scrolls a focused field above the on-screen keyboard. IOS keeps RN's native
 * responder (it follows the keyboard animation itself); Android has no window
 * resize in edge-to-edge, so the field is measured against the reported keyboard
 * height and scrolled manually. When focus arrives before the keyboard opens,
 * the target offset is queued in `pendingScrollRef` until the keyboard padding
 * resizes the content; a new focus, a hidden keyboard and unmount cancel the
 * wait through `pendingCancelRef`.
 * @param event - Focus event carrying the field's native handle.
 * @param deps - Current keyboard height, scroll offset, pending-wait/pending-scroll
 * refs and the scroll view ref.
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

  waitForKeyboard(handle, deps)
}
