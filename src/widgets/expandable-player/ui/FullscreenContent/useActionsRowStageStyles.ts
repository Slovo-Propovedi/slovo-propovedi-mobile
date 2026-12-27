import { type SharedValue, useAnimatedStyle } from 'react-native-reanimated'
import { type ExpandFlightGeometry, useExpandFlightGeometry } from '../../model/expandFlightContext'
import { getExpandActionsPose } from '../ExpandablePlayer/expandActionsPose'
import {
  type ExpandFlightGeometries,
  useExpandFlightDerived,
} from '../ExpandablePlayer/expandFlightDerivedContext'
import { getExpandTransportFlightFromChannels } from '../ExpandablePlayer/getExpandTransportFlightFromChannels'
import { useExpandStaging } from './expandStagingContext'

type ActionSlotKey = 'menu' | 'queue' | 'repeat'

const REST_POSE = {
  opacity: 0,
  transform: [{ translateX: 0 }, { translateY: 0 }, { scaleX: 1 }, { scaleY: 1 }],
}

const getSlotStyle = (
  progress: SharedValue<number> | undefined,
  channels: ExpandFlightGeometry,
  derivedFlight: null | SharedValue<ExpandFlightGeometries>,
  reducedMotion: boolean,
  key: ActionSlotKey,
) => {
  'worklet'
  if (!progress) return REST_POSE

  const flight = derivedFlight?.value.transport ?? getExpandTransportFlightFromChannels(channels)
  const slot = getExpandActionsPose(progress.value, flight, channels, reducedMotion)[key]

  return {
    opacity: slot.opacity,
    transform: [
      { translateX: slot.translateX },
      { translateY: slot.translateY },
      { scaleX: slot.scaleX },
      { scaleY: slot.scaleY },
    ],
  }
}

/**
 * Staged emergence styles of the actions row: repeat and menu spread out from
 * the queue slot at the final growth stage, while the queue grows and fades
 * from the landed play button. Rest poses when the staging scope is absent.
 */
export const useActionsRowStageStyles = () => {
  const staging = useExpandStaging()
  const channels = useExpandFlightGeometry()
  const derivedFlight = useExpandFlightDerived()
  const progress = staging?.progress
  const reducedMotion = staging?.reducedMotion ?? false
  const repeatStyle = useAnimatedStyle(() =>
    getSlotStyle(progress, channels, derivedFlight, reducedMotion, 'repeat'),
  )
  const queueStyle = useAnimatedStyle(() =>
    getSlotStyle(progress, channels, derivedFlight, reducedMotion, 'queue'),
  )
  const menuStyle = useAnimatedStyle(() =>
    getSlotStyle(progress, channels, derivedFlight, reducedMotion, 'menu'),
  )

  return { menuStyle, queueStyle, repeatStyle }
}
