import { type ScrollHandlers, type SharedValue, withSpring } from 'react-native-reanimated'
import { scheduleOnRN } from 'react-native-worklets'
import { nextBarCollapsedState } from 'shared/ui/layout'
import { resolveScrollPillAction } from './searchPillInput'
import { CONTENT_PULL_SPRING } from './searchPillStretch'

interface PlaylistScrollHandlerParams {
  applyBarCollapsed: (isCollapsed: boolean) => void
  contentPull: SharedValue<number>
  isPullActive: SharedValue<boolean>
  isQueryEmpty: SharedValue<boolean>
  isRevealed: SharedValue<boolean>
  isSuspended: SharedValue<boolean>
  previousOffset: SharedValue<number>
  scrollY: SharedValue<number>
  setVisible: (isVisible: boolean) => void
  wasBarCollapsed: SharedValue<boolean>
}

/**
 * Builds the playlist's single scroll worklet: it drives the search pill's
 * scroll branch (iOS-style momentum overscroll; the pull gesture owns the
 * content yield while active) and the floating bottom bar's collapse state. The
 * yield is a wrapper translateY written here, never a scroll offset, so the
 * bar logic keeps reading the real `scrollY`. It is a plain factory because the
 * worklet mutates its shared-value inputs; the hook that owns those values only
 * wires it into `useAnimatedScrollHandler`.
 * @param params - Pill shared state, the bar mirrors and the JS setters.
 * @param params.applyBarCollapsed - Reatom action that sets the bar state.
 * @param params.contentPull - Downward content translation shared value.
 * @param params.isPullActive - Whether the pull gesture owns the pull phase.
 * @param params.isQueryEmpty - Whether the pill query is empty.
 * @param params.isRevealed - Whether the pill is fully revealed.
 * @param params.isSuspended - Whether bar collapse is suspended.
 * @param params.previousOffset - Direction-fallback mirror of the last offset.
 * @param params.scrollY - Live list offset shared value.
 * @param params.setVisible - React state setter for the revealed flag.
 * @param params.wasBarCollapsed - Last bar state applied by the worklet.
 * @returns The scroll handler consumed by `useAnimatedScrollHandler`.
 */
export const createPlaylistScrollHandler = ({
  applyBarCollapsed,
  contentPull,
  isPullActive,
  isQueryEmpty,
  isRevealed,
  isSuspended,
  previousOffset,
  scrollY,
  setVisible,
  wasBarCollapsed,
}: PlaylistScrollHandlerParams): ScrollHandlers<Record<string, unknown>> => ({
  onScroll: event => {
    'worklet'
    const offsetY = event.contentOffset.y
    const delta = offsetY - previousOffset.value
    // Native reports event velocity; react-native-web usually omits it (or
    // sends 0), so fall back to the consecutive-offset delta.
    const reportedVelocity = event.velocity?.y
    const directionVelocity =
      typeof reportedVelocity === 'number' && reportedVelocity !== 0 ? reportedVelocity : delta

    previousOffset.value = offsetY
    scrollY.value = offsetY

    const action = resolveScrollPillAction({
      currentPull: contentPull.value,
      isPullGestureActive: isPullActive.value,
      isQueryEmpty: isQueryEmpty.value,
      isRevealed: isRevealed.value,
      offsetY,
      velocity: directionVelocity,
    })

    if (action.type === 'reveal') {
      isRevealed.value = true
      contentPull.value = withSpring(0, CONTENT_PULL_SPRING)
      scheduleOnRN(setVisible, true)
    } else if (action.type === 'yield') contentPull.value = action.translation
    else if (action.type === 'collapse') {
      isRevealed.value = false
      contentPull.value = withSpring(0, CONTENT_PULL_SPRING)
      scheduleOnRN(setVisible, false)
    }

    if (isSuspended.value) return

    const nextCollapsed = nextBarCollapsedState(offsetY, wasBarCollapsed.value)
    if (nextCollapsed === null) return

    wasBarCollapsed.value = nextCollapsed
    scheduleOnRN(applyBarCollapsed, nextCollapsed)
  },
})
