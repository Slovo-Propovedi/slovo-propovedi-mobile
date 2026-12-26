import { createContext, useContext } from 'react'
import { Platform } from 'react-native'
import { type SharedValue } from 'react-native-reanimated'
import { isDpadNavigationPlatform } from 'shared/lib/tv'

export interface ExpandStaging {
  isSettled: boolean
  progress: SharedValue<number>
  reducedMotion: boolean
}

/** Context carrying the staged expand reveal state to the fullscreen controls. */
export const ExpandStagingContext = createContext<ExpandStaging | null>(null)

/**
 * Reads the staged expand reveal state; null outside the fullscreen content.
 * @returns Staging state or null.
 */
export const useExpandStaging = () => useContext(ExpandStagingContext)

/**
 * Inertness for controls that are still staged-invisible: removes them from the
 * Tab order and pointer focus on web until the expand flight settles, and on
 * D-pad platforms suppresses focus for the whole subtree (`focusable: false`
 * plus Android TV's `tvFocusable: false`, which also blocks descendants).
 * @returns Platform-appropriate inert props while the flight is not settled.
 */
export const useExpandFocusInert = (): {
  focusable?: boolean
  inert?: boolean
  tvFocusable?: boolean
} => {
  const staging = useExpandStaging()
  if (!staging || staging.isSettled) return {}
  if (Platform.OS === 'web') return { inert: true }
  if (isDpadNavigationPlatform()) return { focusable: false, tvFocusable: false }

  return {}
}
