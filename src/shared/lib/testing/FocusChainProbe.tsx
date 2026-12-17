import { useEffect } from 'react'
import { type ViewInstance } from 'react-native'
import { type FocusTargetSlot, useFocusTargetRegistration } from '../list-navigation/focusTargets'

/**
 * Registers a focusable probe in one web chain slot for list boundary tests.
 * @param root0 - Probe props.
 * @param root0.node - Fake/real focus target node the slot should focus.
 * @param root0.slot - Chain slot the probe joins.
 * @returns Nothing; the slot registration is the side effect.
 */
export const FocusChainProbe = ({ node, slot }: { node: ViewInstance; slot: FocusTargetSlot }) => {
  const register = useFocusTargetRegistration(slot)

  useEffect(() => {
    register(node)

    return () => register(null)
  }, [node, register])

  return null
}
