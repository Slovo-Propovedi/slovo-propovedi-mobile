import { type FocusEvent } from 'react-native'

const readNativeTarget = (event: FocusEvent): null | number => {
  const nativeTarget: unknown = event.nativeEvent?.target

  return typeof nativeTarget === 'number' ? nativeTarget : null
}

// New Architecture delivers a host instance as `event.target` and keeps the
// native tag in `nativeEvent.target`; Paper (and tests) put the tag directly on
// `event.target`. A missing target cannot be attributed to another node, so it
// counts as unknown.
const readDirectTarget = (event: FocusEvent): null | number => {
  const target: unknown = event.target

  return typeof target === 'number' ? target : null
}

const readHostTag = (event: FocusEvent): null | number => {
  const target: unknown = event.target
  if (typeof target !== 'object' || target === null) return null
  if (!('_nativeTag' in target)) return null

  const tag: unknown = (target as { _nativeTag?: unknown })._nativeTag

  return typeof tag === 'number' ? tag : null
}

/**
 * Resolves the native view tag that gained or lost focus. Returns null when the
 * event carries no usable target (synthetic calls and tests without payloads).
 * @param event - React Native focus/blur event, when one was supplied.
 * @returns The originating native view tag, or null.
 */
export const resolveFocusEventTarget = (event: FocusEvent | undefined): null | number => {
  if (event === undefined) return null

  return readDirectTarget(event) ?? readNativeTarget(event) ?? readHostTag(event)
}

/**
 * Whether a focus/blur event originated from the given view rather than from a
 * descendant whose event bubbled through it. A missing event payload (direct
 * handler invocations in tests) is accepted as the view's own event.
 * @param event - React Native focus/blur event, when one was supplied.
 * @param ownViewId - Native tag of the view, or null while unmounted.
 * @returns True when the event should be handled by this view.
 */
export const isOwnFocusEvent = (
  event: FocusEvent | undefined,
  ownViewId: null | number,
): boolean => {
  const target = resolveFocusEventTarget(event)
  if (target === null) return true
  if (ownViewId === null) return true

  return target === ownViewId
}
