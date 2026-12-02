import { Gesture, type GestureType } from 'react-native-gesture-handler'
import { type SharedValue, withSpring } from 'react-native-reanimated'
import { scheduleOnRN } from 'react-native-worklets'
import { resolvePullGesturePhase } from './searchPillInput'
import {
  getSearchPillPullStretch,
  isSearchPillRevealPull,
  SEARCH_PILL_HEIGHT,
  SEARCH_PILL_SPRING,
} from './searchPillStretch'

interface PullRevealGestureParams {
  exposed: SharedValue<number>
  isPullActive: SharedValue<boolean>
  isRevealed: SharedValue<boolean>
  previousOffset: SharedValue<number>
  scrollY: SharedValue<number>
  setVisible: (isVisible: boolean) => void
  touchStartY: SharedValue<number>
}

/**
 * Pull-to-reveal gesture for the in-flow search pill. A manual-activation pan
 * over the list starts only when the list is at its top and the user drags
 * downward; it then writes the SAME exposed/revealed shared values the scroll
 * worklet owns, so the scroll path skips the stretch while this gesture is
 * active and the two inputs cannot race. Below the reveal threshold the release
 * springs the pill back; the scroll path still serves iOS overscroll.
 * @param params - Pill shared state, the list offset and the visibility setter.
 * @param params.exposed - Exposed pill height consumed by the list item.
 * @param params.isPullActive - Set while the gesture owns the pull phase.
 * @param params.isRevealed - Whether the pill is fully revealed.
 * @param params.previousOffset - Scroll bookkeeping mirror, kept fresh so the
 *   first scroll event after the handoff cannot compute a stale velocity.
 * @param params.scrollY - Live list offset, read on the UI thread.
 * @param params.setVisible - React state setter for the revealed flag.
 * @param params.touchStartY - Absolute Y of the touch-down, per gesture.
 * @returns The pan gesture to attach over the scrolling list.
 */
export const createPullRevealGesture = ({
  exposed,
  isPullActive,
  isRevealed,
  previousOffset,
  scrollY,
  setVisible,
  touchStartY,
}: PullRevealGestureParams): GestureType =>
  Gesture.Pan()
    .manualActivation(true)
    .onTouchesDown((event, manager) => {
      'worklet'
      touchStartY.value = event.allTouches[0]?.absoluteY ?? 0
      if (resolvePullGesturePhase({ deltaY: 0, offsetY: scrollY.value }) === 'fail') manager.fail()
    })
    .onTouchesMove((event, manager) => {
      'worklet'
      const touch = event.allTouches[0]
      if (!touch) return

      const phase = resolvePullGesturePhase({
        deltaY: touch.absoluteY - touchStartY.value,
        offsetY: scrollY.value,
      })

      if (phase === 'activate') manager.activate()
      else if (phase === 'fail') manager.fail()
    })
    .onStart(() => {
      'worklet'
      isPullActive.value = true
      previousOffset.value = scrollY.value
    })
    .onUpdate(event => {
      'worklet'
      if (isRevealed.value) return

      const pull = event.translationY
      exposed.value = getSearchPillPullStretch(pull)

      if (!isSearchPillRevealPull(pull)) return

      isRevealed.value = true
      exposed.value = withSpring(SEARCH_PILL_HEIGHT, SEARCH_PILL_SPRING)
      scheduleOnRN(setVisible, true)
    })
    .onFinalize(() => {
      'worklet'
      isPullActive.value = false
      previousOffset.value = scrollY.value
      if (isRevealed.value) return
      if (exposed.value > 0) exposed.value = withSpring(0, SEARCH_PILL_SPRING)
    })
