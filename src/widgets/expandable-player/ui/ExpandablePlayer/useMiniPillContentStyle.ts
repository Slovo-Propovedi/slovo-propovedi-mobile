import { type SharedValue, useAnimatedStyle, useReducedMotion } from 'react-native-reanimated'
import { getExpandArtworkSheetRide } from '../../lib/expandArtworkStage'
import { getExpandPillContentOpacity } from '../../lib/expandStages'
import { useExpandFlightGeometry } from '../../model/expandFlightContext'
import { useExpandFlightDerived } from './expandFlightDerivedContext'
import { getExpandArtworkFlightFromChannels } from './getExpandArtworkFlightFromChannels'

/**
 * Early smooth fade of the mini pill's own title/transport while the expanding
 * sheet takes over, plus the same sheet-ride translate the cover uses in phase 1
 * (derived from the shared flight channels, so the content can never run ahead
 * or behind the form and cover). Reverses on collapse.
 * @param progress - Expand/collapse progress (0 = mini pill, 1 = fullscreen).
 */
export const useMiniPillContentStyle = (progress: SharedValue<number>) => {
  const channels = useExpandFlightGeometry()
  const derivedFlight = useExpandFlightDerived()
  const reducedMotion = useReducedMotion()

  return useAnimatedStyle(() => {
    const flight = derivedFlight?.value.artwork ?? getExpandArtworkFlightFromChannels(channels)
    const p = progress.value

    return {
      opacity: getExpandPillContentOpacity(p, reducedMotion),
      transform: [{ translateY: getExpandArtworkSheetRide(p, flight) }],
    }
  })
}
