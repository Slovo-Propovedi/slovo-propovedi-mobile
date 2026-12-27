import {
  type SharedValue,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated'
import {
  getGlassCrossfadeOpacity,
  GLASS_FLIGHT_CROSSFADE_MS,
} from '../lib/getGlassCrossfadeOpacity'
import { getGlassFlightState } from '../lib/getGlassFlightState'
import { expandGestureActiveSv } from './expandGestureActivity'

/**
 * Crossfades the resting hardware-blur glass against the flight glass surface. The
 * mix follows the UI-thread flight state machine (drag, interior progress,
 * lagging settle commit) and only animates on state transitions, so the glass
 * swap adds no per-frame JS or layout work. Every input is a shared value — no
 * captured React prop can go stale between the settle commit and its effect.
 * Rapid flight↔rest flips are last-write-wins: Reanimated cancels the previous
 * timing animation on the same shared value when a new one is assigned.
 * @param progress - Expand/collapse progress shared value.
 * @param settledExpandedSv - UI-thread mirror of the settled expand state.
 * @param restCommittedExpandedSv - UI-thread mirror of the committed resting layout.
 */
export const useGlassFlightOpacity = (
  progress: SharedValue<number>,
  settledExpandedSv: SharedValue<boolean>,
  restCommittedExpandedSv: SharedValue<boolean>,
) => {
  const mix = useSharedValue(0)
  useAnimatedReaction(
    () =>
      getGlassFlightState(
        progress.value,
        expandGestureActiveSv.value,
        settledExpandedSv.value,
        restCommittedExpandedSv.value,
      ),
    (state, previous) => {
      if (state === previous) return

      mix.value = withTiming(state === 'flight' ? 1 : 0, {
        duration: GLASS_FLIGHT_CROSSFADE_MS,
      })
    },
    [restCommittedExpandedSv, settledExpandedSv],
  )
  const blurOpacityStyle = useAnimatedStyle(() => ({
    opacity: 1 - getGlassCrossfadeOpacity(mix.value),
  }))
  const flightOpacityStyle = useAnimatedStyle(() => ({
    opacity: getGlassCrossfadeOpacity(mix.value),
  }))

  return { blurOpacityStyle, flightOpacityStyle, glassFlightMix: mix }
}
