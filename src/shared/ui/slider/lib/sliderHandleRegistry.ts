import { type SliderFocusHandle } from './sliderFocus.types'

const handlesByRoot = new WeakMap<object, () => null | SliderFocusHandle>()

/**
 * Binds a slider focus handle to its root DOM element so a neighbouring slider
 * (its header's ArrowUp) can reach the previous slider's remembered entry.
 * @param root - Slider root DOM element.
 * @param getHandle - Lazy handle getter (the handle publishes after mount).
 * @returns Teardown that removes the registration.
 */
export const registerSliderHandle = (
  root: unknown,
  getHandle: () => null | SliderFocusHandle,
): (() => void) => {
  if (typeof root !== 'object' || root === null) return () => {}
  handlesByRoot.set(root, getHandle)

  return () => {
    handlesByRoot.delete(root)
  }
}

/**
 * Reads the slider focus handle registered for a root DOM element.
 * @param root - Slider root DOM element (or null when unresolved).
 * @returns The published handle, or null when this root has none.
 */
export const getSliderHandle = (root: unknown): null | SliderFocusHandle => {
  if (typeof root !== 'object' || root === null) return null

  return handlesByRoot.get(root)?.() ?? null
}
