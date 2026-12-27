import { createContext, useContext } from 'react'
import { type SharedValue } from 'react-native-reanimated'

/**
 * Pre-paint geometry channels of the expand flight: the container geometry,
 * the persistent cover and the pill content all derive their flight from these
 * exact shared values, so no layer can drift onto captured render-time inputs.
 */
export interface ExpandFlightGeometry {
  /** Bottom-bar morph progress shared by every layer. */
  barProgress: SharedValue<number>
  /** Chrome content width the compact pill is sized from. */
  contentWidthShared: SharedValue<number>
  /** OS font scale used by the fullscreen middle-area seed. */
  fontScaleShared: SharedValue<number>
  /** Platform-forced wide layout flag (Android TV). */
  forceWide: boolean
  /** Full device screen height (the window/viewport height). */
  fullScreenHeightShared: SharedValue<number>
  /** Live left safe-area inset. */
  leftInsetShared: SharedValue<number>
  /** Whether the platform has no touch-primary input (TV or desktop web). */
  nonTouch: boolean
  /** Live right safe-area inset. */
  rightInsetShared: SharedValue<number>
  /** Live window width. */
  screenWidthShared: SharedValue<number>
  /** Measured height of the floating tab row. */
  tabBarHeightShared: SharedValue<number>
  /** Live top safe-area inset (the fullscreen header / grabber zone). */
  topInsetShared: SharedValue<number>
  /** The chrome's bottom padding, the wide pill's rest line. */
  wideBottomInsetShared: SharedValue<number>
}

const ExpandFlightContext = createContext<ExpandFlightGeometry | null>(null)

export const ExpandFlightProvider = ExpandFlightContext.Provider

/**
 * Reads the shared flight channels from the player scope.
 * @returns The provider's flight geometry channels.
 */
export const useExpandFlightGeometry = (): ExpandFlightGeometry => {
  const geometry = useContext(ExpandFlightContext)
  if (!geometry) throw new Error('useExpandFlightGeometry must be used inside ExpandFlightScope')

  return geometry
}
