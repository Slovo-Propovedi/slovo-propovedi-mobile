import { createContext, useContext } from 'react'
import { Platform } from 'react-native'
import { type SharedValue } from 'react-native-reanimated'
import { type ExpandArtworkStart } from '../../lib/expandArtworkStage'

export interface ExpandStaging {
  artworkStart: ExpandArtworkStart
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
 * Web inertness for controls that are still staged-invisible: removes them
 * from the Tab order and pointer focus until the expand flight settles.
 * @returns Web-only inert props while the flight is not settled.
 */
export const useExpandFocusInert = (): { inert?: boolean } => {
  const staging = useExpandStaging()

  return Platform.OS === 'web' && staging && !staging.isSettled ? { inert: true } : {}
}
