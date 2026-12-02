import { Gesture, type GestureType } from 'react-native-gesture-handler'
import { type SharedValue, withSpring } from 'react-native-reanimated'
import { scheduleOnRN } from 'react-native-worklets'
import { resolvePullGesturePhase } from './searchPillInput'
import {
  CONTENT_PULL_SPRING,
  getContentPullTranslation,
  isSearchPillRevealPull,
} from './searchPillStretch'

interface PullRevealGestureParams {
  contentPull: SharedValue<number>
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
 * downward. While the pull lasts the pill stays completely hidden and the
 * scroll content yields with the damped resistance; crossing the threshold
 * springs the content back and reveals the finished pill in one step. The
 * gesture writes the SAME content/revealed shared values the scroll worklet
 * owns, so the scroll path skips the yield while this gesture is active and the
 * two inputs cannot race.
 * @param params - Content shared state, the list offset and the visibility setter.
 * @param params.contentPull - Downward content translation driven by the pull.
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
  contentPull,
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
      contentPull.value = getContentPullTranslation(pull)

      if (!isSearchPillRevealPull(pull)) return

      isRevealed.value = true
      contentPull.value = withSpring(0, CONTENT_PULL_SPRING)
      scheduleOnRN(setVisible, true)
    })
    .onFinalize(() => {
      'worklet'
      isPullActive.value = false
      previousOffset.value = scrollY.value
      if (isRevealed.value) return
      if (contentPull.value > 0) contentPull.value = withSpring(0, CONTENT_PULL_SPRING)
    })
