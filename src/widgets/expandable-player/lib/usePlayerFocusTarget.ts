import { useAtom, useCtx } from '@reatom/npm-react'
import { type Ref, type RefCallback, useCallback, useEffect, useRef, useState } from 'react'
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
 * @param isActive - Whether the target's page/owner is currently visible.
 * @param keepPendingWhenInactive - Whether an inactive target keeps a matching
 *   request pending until it becomes active (staged expand flight).
 * @returns Callback ref to attach to the control.
 */
export const usePlayerFocusTarget = (
  target: PlayerFocusTarget,
  externalRef?: Ref<ViewInstance>,
  isActive = true,
  keepPendingWhenInactive = false,
): RefCallback<ViewInstance> => {
  const ctx = useCtx()
  const [request] = useAtom(playerFocusRequestAtom)
  const [node, setNode] = useState<null | ViewInstance>(null)
  // Synchronous mount marker: `node` state lags a detaching ref until its
  // setState render commits, so the effect must verify the node is still live
  // before moving focus onto it (a detached view is already unmounted).
  const mountedNodeRef = useRef<null | ViewInstance>(null)
  // Request this hook is holding pending a settle; released on unmount so an
  // aborted flight cannot leak autofocus into the next expand.
  const heldRequestRef = useRef<null | PlayerFocusTarget>(null)

  useEffect(() => {
    if (request !== target) {
      heldRequestRef.current = null
      return
    }
    if (!isActive) {
      // A hidden page's control cannot take real focus; drop the request so a
      // later page reveal cannot claim a stale handoff. A staged expand target
      // waits instead: the request lands once its reveal settles.
      heldRequestRef.current = keepPendingWhenInactive ? target : null
      if (!keepPendingWhenInactive) consumePlayerFocusRequest(ctx, target)
      return
    }
    heldRequestRef.current = null
    if (node === null || mountedNodeRef.current !== node) return
    // Never let the handoff scroll: the target band may sit on a pager page
    // that is still sliding in (or clipped by the `overflow: hidden` clip
    // area), and a browser scroll-into-view would leave the clip scrolled
    // past the compact cover once the pager lands.
    if (Platform.OS === 'web') focusDomNode(node, { preventScroll: true })
    else if (isTVPlatform()) requestNativeFocus(node)
    else return
    consumePlayerFocusRequest(ctx, target)
  }, [ctx, isActive, keepPendingWhenInactive, node, request, target])

  useEffect(
    () => () => {
      const held = heldRequestRef.current
      // A foreign/newer request is left untouched by the target-id guard.
      if (held !== null) consumePlayerFocusRequest(ctx, held)
    },
    [ctx],
  )

  const setNodeRef = useCallback((next: null | ViewInstance) => {
    mountedNodeRef.current = next
    setNode(next)
  }, [])

  return useMergedRef<ViewInstance>(externalRef ?? null, setNodeRef)
}
