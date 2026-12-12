import { type MutableRefObject } from 'react'
import {
  type FocusEvent,
  Keyboard,
  Platform,
  type ScrollViewInstance,
  UIManager,
} from 'react-native'

// Отступ от клавиатуры, когда поле поднимают в видимую область.
const KEYBOARD_SCROLL_OFFSET = 16

interface ScrollFieldDeps {
  /** Top edge of the on-screen keyboard in window coordinates; zero when hidden. */
  keyboardTopRef: MutableRefObject<number>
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
  keyboardTop: number,
  { offsetRef, scrollRef }: ScrollFieldDeps,
) => {
  if (scrollRef.current === null || keyboardTop <= 0) return null

  const field = await measureInWindow(handle)
  const visibleBottom = keyboardTop - KEYBOARD_SCROLL_OFFSET
  // A dead native handle measures as undefined, which poisons the sum into NaN.
  const overlap = field.y + field.height - visibleBottom
  if (!Number.isFinite(overlap) || overlap <= 0) return null

  return offsetRef.current + overlap
}

const scrollAboveKeyboard = async (handle: number, keyboardTop: number, deps: ScrollFieldDeps) => {
  const targetY = await computeTargetY(handle, keyboardTop, deps)
  if (targetY === null) return

  deps.scrollRef.current?.scrollTo({ animated: true, y: targetY })
}

const queueScrollAboveKeyboard = async (
  handle: number,
  keyboardTop: number,
  deps: ScrollFieldDeps,
) => {
  const targetY = await computeTargetY(handle, keyboardTop, deps)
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
    deps.keyboardTopRef.current = event.endCoordinates.screenY
    void queueScrollAboveKeyboard(handle, event.endCoordinates.screenY, deps)
  })
  // A keyboard hidden before its padding is laid out must drop the wait.
  const hideSubscription = Keyboard.addListener('keyboardDidHide', cancel)

  deps.pendingCancelRef.current = cancel
}

/**
 * Resolves the focused field's native tag. The New Architecture delivers a
 * host instance as `event.target` and keeps the tag in `nativeEvent.target`;
 * Paper (and tests) put the tag directly on `event.target`.
 * @param event - Focus event from the field.
 */
const resolveFieldHandle = (event: FocusEvent): null | number => {
  if (typeof event.target === 'number') return event.target

  const nativeTarget: unknown = event.nativeEvent?.target

  return typeof nativeTarget === 'number' ? nativeTarget : null
}

/**
 * Scrolls a focused field above the on-screen keyboard. IOS keeps RN's native
 * responder (it follows the keyboard animation itself); Android has no window
 * resize in edge-to-edge, so the field is measured against the keyboard's top
 * edge and scrolled manually. When focus arrives before the keyboard opens,
 * the target offset is queued in `pendingScrollRef` until the keyboard padding
 * resizes the content; a new focus, a hidden keyboard and unmount cancel the
 * wait through `pendingCancelRef`.
 * @param event - Focus event carrying the field's native handle.
 * @param deps - Current keyboard top, scroll offset, pending-wait/pending-scroll
 * refs and the scroll view ref.
 */
export const scrollFocusedFieldIntoView = (event: FocusEvent, deps: ScrollFieldDeps) => {
  if (Platform.OS === 'web') return

  const handle = resolveFieldHandle(event)
  const scroll = deps.scrollRef.current
  if (handle === null || scroll === null) return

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

  if (deps.keyboardTopRef.current > 0) {
    void scrollAboveKeyboard(handle, deps.keyboardTopRef.current, deps)
    return
  }

  waitForKeyboard(handle, deps)
}
