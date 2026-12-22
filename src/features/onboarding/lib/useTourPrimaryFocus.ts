import { reatomContext } from '@reatom/npm-react'
import { useContext, useEffect, useRef } from 'react'
import { Platform, type ViewInstance } from 'react-native'
import { isKeyboardFocusAtom } from 'shared/lib/focus-visibility/isKeyboardFocus'
import { focusDomNode } from 'shared/lib/tab-cycle'

/**
 * Web keyboard arrival of a tour card: when a card mounts (or its primary action
 * swaps between «Далее»/«Готово») with keyboard modality armed, move DOM focus
 * onto the card's primary button once its node is attached. If the primary
 * button mounts later (waiting for its target / wait condition), the pending
 * request is consumed when the node registers. Pointer-opened cards leave focus
 * alone because the modality snapshot at the card change is disarmed.
 * @param options - Card identity and mounted primary-action node.
 * @param options.focusKey - Stable identity of the card + primary action label.
 * @param options.node - Primary action node, or null while it is not mounted.
 */
export const useTourPrimaryFocus = ({
  focusKey,
  node,
}: {
  focusKey: string
  node: null | ViewInstance
}): void => {
  const ctx = useContext(reatomContext)
  const lastKeyRef = useRef<null | string>(null)
  const pendingRef = useRef(false)

  useEffect(() => {
    if (Platform.OS !== 'web') return
    if (lastKeyRef.current !== focusKey) {
      lastKeyRef.current = focusKey
      pendingRef.current = ctx === null ? false : ctx.get(isKeyboardFocusAtom)
    }
    if (!pendingRef.current || node === null) return
    pendingRef.current = false
    focusDomNode(node)
  }, [ctx, focusKey, node])
}
