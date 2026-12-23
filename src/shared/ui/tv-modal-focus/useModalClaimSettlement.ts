import { useCallback, useEffect, useState } from 'react'

/**
 * Gates the dismiss control's focusability: the close X joins the D-pad cycle
 * one commit after the initial claim, so the native first-focusable walk of
 * that claim can never land on it.
 * @returns Settlement flag and the claim-settled notifier.
 */
export const useModalClaimSettlement = () => {
  const [claimTick, setClaimTick] = useState(0)
  const [isDismissFocusable, setIsDismissFocusable] = useState(false)

  useEffect(() => {
    if (claimTick === 0 || isDismissFocusable) return
    // eslint-disable-next-line react-hooks/set-state-in-effect, react-hooks-extra/no-direct-set-state-in-use-effect -- the dismiss node joins the D-pad cycle only after the initial claim has settled
    setIsDismissFocusable(true)
  }, [claimTick, isDismissFocusable])

  // Returning the same tick after settlement lets React bail out, so post-settlement
  // claims (tour claimKey, content switches) stop re-rendering the scope.
  const settleClaim = useCallback(() => setClaimTick(tick => (tick === 0 ? 1 : tick)), [])

  return { isDismissFocusable, settleClaim }
}
