import { type Ctx } from '@reatom/framework'
import { useCallback } from 'react'
import { type ViewInstance } from 'react-native'
import { firstRenderedFocusable, focusDomNodeVerified } from '../tab-cycle/webTabCycle.focus'
import { type ListFocusModel } from './createListFocusModel'
import { useRegionEntryPublisher } from './regionEntry'

interface ListRegionEntryParams {
  containerNodeRef: NodeRef
  ctx: Ctx
  model: ListFocusModel
  nodesRef?: RovingNodesRef
}

interface NodeRef {
  current: unknown
}

interface RovingNodesRef {
  current: Map<number, null | ViewInstance>
}

/**
 * Publishes a roving list as a content region in the generic region-entry
 * contract: Shift+Tab from the mini pill island returns to the remembered row
 * (from the list model), falling back to the first rendered row. Focus is
 * verified against `document.activeElement` so hidden memory never consumes
 * the key.
 * @param params - List container ref, Reatom context, model and mounted nodes.
 * @param params.containerNodeRef - DOM node ref of the list container.
 * @param params.ctx - Reatom context holding the list model atoms.
 * @param params.model - List focus model with the remembered ordinal.
 * @param params.nodesRef - Mounted roving nodes by flat ordinal.
 */
export const useListRegionEntryPublisher = ({
  containerNodeRef,
  ctx,
  model,
  nodesRef,
}: ListRegionEntryParams): void => {
  const focusEntry = useCallback(
    (_root: unknown): boolean => {
      const remembered = ctx.get(model.lastFocusedAtom)
      const rememberedNode =
        remembered === null || nodesRef === undefined
          ? null
          : (nodesRef.current.get(remembered) ?? null)
      if (focusDomNodeVerified(rememberedNode)) return true
      const fallbackNode =
        nodesRef?.current.get(0) ?? firstRenderedFocusable(containerNodeRef.current)

      return focusDomNodeVerified(fallbackNode)
    },
    [containerNodeRef, ctx, model, nodesRef],
  )
  useRegionEntryPublisher({ focusEntry, getAnchor: () => containerNodeRef.current, kind: 'list' })
}
