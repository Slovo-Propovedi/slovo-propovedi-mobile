import { useMemo } from 'react'
import { type TvModalFocusNodes } from './tvModalFocusContext'
import { firstNode, lastNode, type RegistryState } from './tvModalFocusRegistry'

/**
 * Resolves the role nodes of one scope state. The newest dismiss control wins:
 * the inline form's return X mounts after the modal-level close X and stays the
 * field's Up target.
 * @param state - Current registry state.
 * @returns Role nodes for consumers that route to them.
 */
export const useTvModalFocusNodes = (state: RegistryState): TvModalFocusNodes => {
  const inputHostNode = firstNode(state.inputHost)
  const inputNode = firstNode(state.input)
  const primaryNode = firstNode(state.primary)
  const dismissNode = lastNode(state.dismiss)

  return useMemo<TvModalFocusNodes>(
    () => ({ dismissNode, inputHostNode, inputNode, primaryNode }),
    [dismissNode, inputHostNode, inputNode, primaryNode],
  )
}
