import { useCtx } from '@reatom/npm-react'
import { useEffect, useRef } from 'react'
import { Platform, type ViewInstance } from 'react-native'
import { type ListFocusModel } from '../list-navigation/createListFocusModel'

interface ListFocusReturnParams {
  isScreenFocused: boolean
  model: ListFocusModel
  nodesRef: { current: Map<number, null | ViewInstance> }
  restoreFocusOnReturn: boolean
}

/**
 * Web: focuses the remembered flat element when the owning screen regains
 * focus after a sub-screen was pushed and popped. The model stays mounted, so
 * the last focused ordinal is still valid; a fresh mount never takes focus.
 * @param params - Focus model, mounted nodes and screen focus state.
 * @param params.isScreenFocused - Whether the owning screen is the active route.
 * @param params.model - List focus model with the remembered ordinal.
 * @param params.nodesRef - Mounted DOM nodes by flat ordinal.
 * @param params.restoreFocusOnReturn - Enables the return-focus restore.
 */
export const useListFocusReturn = ({
  isScreenFocused,
  model,
  nodesRef,
  restoreFocusOnReturn,
}: ListFocusReturnParams): void => {
  const modelCtx = useCtx()
  const wasScreenFocusedRef = useRef(isScreenFocused)
  useEffect(() => {
    const wasFocused = wasScreenFocusedRef.current
    wasScreenFocusedRef.current = isScreenFocused
    if (Platform.OS !== 'web' || !restoreFocusOnReturn) return
    if (!isScreenFocused || wasFocused) return
    const remembered = modelCtx.get(model.lastFocusedAtom)
    const node = remembered === null ? undefined : nodesRef.current.get(remembered)
    if (node != null && 'focus' in node && typeof node.focus === 'function') node.focus()
  }, [isScreenFocused, model, modelCtx, nodesRef, restoreFocusOnReturn])
}
