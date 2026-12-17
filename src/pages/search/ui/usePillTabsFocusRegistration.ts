import { useCallback } from 'react'
import { type ViewInstance } from 'react-native'
import { useFocusTargetRegistration } from 'shared/lib/list-navigation'

/**
 * Callback ref publishing the first results pill in the page `pageTabs` chain
 * slot only while the row is actually revealed in the results pose.
 * @param active - Whether the results tabs may join the page chain.
 * @returns Ref for the first results segment.
 */
export const usePillTabsFocusRegistration = (active: boolean) => {
  const register = useFocusTargetRegistration('pageTabs')

  return useCallback(
    (node: null | ViewInstance) => {
      register(active ? node : null)
    },
    [active, register],
  )
}
