import { createContext, useContext } from 'react'
import { type SharedValue } from 'react-native-reanimated'
import { type ExpandArtworkFlight } from '../../lib/expandArtworkFlight'
import { type ExpandTitleFlight } from './expandTitlePose'
import { type ExpandTransportFlight } from './expandTransportFlight.types'

/** Channel-derived expand flight geometries shared by every pose worklet. */
export interface ExpandFlightGeometries {
  artwork: ExpandArtworkFlight
  title: ExpandTitleFlight
  transport: ExpandTransportFlight
}

const ExpandFlightDerivedContext = createContext<null | SharedValue<ExpandFlightGeometries>>(null)

export const ExpandFlightDerivedProvider = ExpandFlightDerivedContext.Provider

/**
 * Channel-cached expand flight geometries. Recomputed only when a geometry
 * channel changes (rotation, resize, bar morph), never on the per-frame
 * progress updates; null outside `ExpandFlightScope` (tests and standalone
 * consumers fall back to deriving from the channels inline).
 */
export const useExpandFlightDerived = (): null | SharedValue<ExpandFlightGeometries> =>
  useContext(ExpandFlightDerivedContext)
