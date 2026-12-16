import { type ViewInstance } from 'react-native'
import { requestNativeFocus } from 'shared/lib/tv'
import { type CaretEdge, type FieldArrowDirection } from './searchFieldArrowOutcome'

const hasNativeFocusRequest = (node: null | ViewInstance): boolean =>
  node != null && 'requestTVFocus' in node && typeof node.requestTVFocus === 'function'

/**
 * Leaves the focused search field through the page focus chain. A Down with no
 * registered page target is not intercepted at all: the edge marker stays
 * intact and the key is left to native routing instead of being swallowed.
 * @param params - Exit direction, marker consumer and resolved chain nodes.
 * @param params.direction - Arrow direction that reached the field edge.
 * @param params.exitEdge - Caret edge marker the native move may have burned.
 * @param params.rightActionNode - Trailing action button for a Right exit.
 * @param params.takeEdgeMarker - Consumes a pending native edge-move marker.
 * @param params.targets - Resolved Up/Down chain target nodes.
 * @param params.targets.down - Page action/list target for a Down exit.
 * @param params.targets.up - Header island target for an Up exit.
 */
export const tryLeaveSearchField = ({
  direction,
  exitEdge,
  rightActionNode,
  takeEdgeMarker,
  targets,
}: {
  direction: FieldArrowDirection
  exitEdge: CaretEdge
  rightActionNode: null | ViewInstance
  takeEdgeMarker: (edge: CaretEdge) => boolean
  targets: { down: null | ViewInstance; up: null | ViewInstance }
}): void => {
  if (direction === 'down' && !hasNativeFocusRequest(targets.down)) return
  if (takeEdgeMarker(exitEdge)) return

  if (direction === 'up') requestNativeFocus(targets.up)
  else if (direction === 'down') requestNativeFocus(targets.down)
  else requestNativeFocus(rightActionNode)
}
