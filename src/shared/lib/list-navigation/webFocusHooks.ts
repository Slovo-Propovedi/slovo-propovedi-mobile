import { useAtom, useCtx } from '@reatom/npm-react'
import { useCallback, useEffect, useRef } from 'react'
import { Platform } from 'react-native'
import {
  appendWebFocus,
  removeWebFocus,
  topWebFocus,
  type WebFocusSlot,
  webFocusStacksAtom,
} from './webFocusChain'

/**
 * Latest focus action registered in one web chain slot.
 * @param slot - Chain slot to read.
 * @returns Callable that moves DOM focus, or null while the slot is empty.
 */
export const useWebFocusAction = (slot: WebFocusSlot): (() => boolean) | null => {
  const [stacks] = useAtom(webFocusStacksAtom)

  return topWebFocus(stacks, slot)
}

/**
 * Registers a focus callback in a web chain slot (used by lists whose entry
 * point is the roving row rather than a focusable container element).
 * @param slot - Chain slot the callback joins.
 * @param focus - Callback that moves focus into the surface.
 * @param enabled - Whether the callback may join the chain.
 */
export const useWebFocusActionRegistration = (
  slot: WebFocusSlot,
  focus: () => boolean,
  enabled = true,
): void => {
  const modelCtx = useCtx()
  const focusRef = useRef(focus)
  useEffect(() => {
    focusRef.current = focus
  })

  useEffect(() => {
    if (Platform.OS !== 'web' || !enabled) return
    const id = Symbol(slot)
    const register = () => focusRef.current()
    appendWebFocus(modelCtx, slot, id, register)

    return () => removeWebFocus(modelCtx, slot, id)
  }, [enabled, modelCtx, slot])
}

interface WebFocusKeyEvent {
  key: string
  preventDefault: () => void
  stopPropagation?: () => void
}

const isWebFocusKeyEvent = (event: unknown): event is WebFocusKeyEvent =>
  typeof event === 'object' &&
  event !== null &&
  'key' in event &&
  'preventDefault' in event &&
  typeof event.key === 'string' &&
  typeof event.preventDefault === 'function'

/**
 * Web key handler that moves focus to a chain slot on one specific arrow key.
 * Used by horizontal controls (search categories) whose vertical arrow presses
 * the page chain owns.
 * @param slot - Chain slot to focus.
 * @param key - DOM key that triggers the jump.
 * @param enabled - Whether the handler may consume the key.
 * @returns Keydown handler that consumes the event only when it moved focus.
 */
export const useWebFocusOnKey = (
  slot: WebFocusSlot,
  key: string,
  enabled = true,
): ((event: unknown) => void) => {
  const focusAction = useWebFocusAction(slot)

  return useCallback(
    (event: unknown) => {
      if (!enabled || Platform.OS !== 'web') return
      if (!isWebFocusKeyEvent(event) || event.key !== key) return
      if (focusAction === null || !focusAction()) return
      event.preventDefault()
      event.stopPropagation?.()
    },
    [enabled, focusAction, key],
  )
}
