import { useAnimatedStyle } from 'react-native-reanimated'
import { useExpandFlightGeometry } from '../../model/expandFlightContext'
import { getExpandFavoritesPose } from '../ExpandablePlayer/expandFavoritesPose'
import { useExpandFlightDerived } from '../ExpandablePlayer/expandFlightDerivedContext'
import { getExpandTitleFlightFromChannels } from '../ExpandablePlayer/getExpandTitleFlightFromChannels'
import { useExpandStaging } from './expandStagingContext'

const REST_POSE = { opacity: 0, transform: [{ translateX: 0 }] }

/**
 * Staged emergence style of the favorites cluster: slides out from behind the
 * persistent title block while hidden, ramping in only after its centre clears
 * the block's rect. Rest pose when the staging scope is absent.
 */
export const useFavoritesRevealStyle = () => {
  const staging = useExpandStaging()
  const channels = useExpandFlightGeometry()
  const derivedFlight = useExpandFlightDerived()
  const progress = staging?.progress
  const reducedMotion = staging?.reducedMotion ?? false

  return useAnimatedStyle(() => {
    if (!progress) return REST_POSE

    const flight = derivedFlight?.value.title ?? getExpandTitleFlightFromChannels(channels)
    const pose = getExpandFavoritesPose(progress.value, flight, channels, reducedMotion)

    return { opacity: pose.opacity, transform: [{ translateX: pose.translateX }] }
  })
}
