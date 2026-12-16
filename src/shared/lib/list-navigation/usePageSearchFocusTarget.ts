import { type RefCallback, type RefObject, useCallback } from 'react'
import { type ViewInstance } from 'react-native'
import { useMergedRef } from '../hooks/useMergedRef'
import { useFocusTargetRegistration } from './focusTargets'

/**
 * Ref of a page search field node that joins the page's D-pad focus chain as
 * the `pageSearch` target only while the field is active in its slot. Neighbor
 * controls (header/tab bar, action row, list container) route to this tag, so
 * the field stays reachable from anywhere on the page.
 * @param active - Whether the field currently owns the page's search focus slot.
 * @param inputRef - The field's own imperative ref.
 * @returns Merged callback ref for the field host/input.
 */
export const usePageSearchFocusTarget = <T extends ViewInstance>(
  active: boolean,
  inputRef: RefObject<null | T>,
): RefCallback<T> => {
  const register = useFocusTargetRegistration('pageSearch')
  const registerRef = useCallback(
    (node: null | ViewInstance) => {
      register(active ? node : null)
    },
    [active, register],
  )

  return useMergedRef<T>(inputRef, registerRef)
}
