import { useAtom, useCtx } from '@reatom/npm-react'
import { type Ref, type RefCallback, useCallback, useEffect, useState } from 'react'
import { Platform, type ViewInstance } from 'react-native'
import { useMergedRef } from 'shared/lib/hooks/useMergedRef'
import { focusDomNode } from 'shared/lib/tab-cycle'
import { isTVPlatform, requestNativeFocus } from 'shared/lib/tv'
import {
  consumePlayerFocusRequest,
  playerFocusRequestAtom,
  type PlayerFocusTarget,
} from '../model/playerFocusRequest'

/**
 * Ref callback of a control participating in keyboard-only player autofocus:
 * attaches the node to the caller's ref and, once the node is mounted while a
 * matching one-shot request is pending, moves focus onto it (DOM focus on web,
 * native TV focus request on D-pad platforms) and consumes the request.
 * @param target - Request target this control answers to.
 * @param externalRef - Optional roving/focus-chain ref to keep receiving the node.
 * @returns Callback ref to attach to the control.
 */
export const usePlayerFocusTarget = (
  target: PlayerFocusTarget,
  externalRef?: Ref<ViewInstance>,
): RefCallback<ViewInstance> => {
  const ctx = useCtx()
  const [request] = useAtom(playerFocusRequestAtom)
  const [node, setNode] = useState<null | ViewInstance>(null)

  useEffect(() => {
    if (request !== target || node === null) return
    // Never let the handoff scroll: the target band may sit on a pager page
    // that is still sliding in (or clipped by the `overflow: hidden` clip
    // area), and a browser scroll-into-view would leave the clip scrolled
    // past the compact cover once the pager lands.
    if (Platform.OS === 'web') focusDomNode(node, { preventScroll: true })
    else if (isTVPlatform()) requestNativeFocus(node)
    else return
    consumePlayerFocusRequest(ctx, target)
  }, [ctx, node, request, target])

  const setNodeRef = useCallback((next: null | ViewInstance) => setNode(next), [])

  return useMergedRef<ViewInstance>(externalRef ?? null, setNodeRef)
}
