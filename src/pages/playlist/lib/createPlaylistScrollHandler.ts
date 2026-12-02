import { type ScrollHandlers, type SharedValue } from 'react-native-reanimated'
import { scheduleOnRN } from 'react-native-worklets'
import { nextBarCollapsedState } from 'shared/ui/layout'
import { resolveScrollPillAction } from './searchPillInput'

interface PlaylistScrollHandlerParams {
  applyBarCollapsed: (isCollapsed: boolean) => void
  cancelReveal: () => void
  isPullActive: SharedValue<boolean>
  isQueryEmpty: SharedValue<boolean>
  isRevealed: SharedValue<boolean>
  isSuspended: SharedValue<boolean>
  previousOffset: SharedValue<number>
  revealAfterDelay: () => void
  scrollY: SharedValue<number>
  setVisible: (isVisible: boolean) => void
  wasBarCollapsed: SharedValue<boolean>
}

/**
 * Builds the playlist's single scroll worklet: it drives the search pill's
 * scroll branch (iOS-style momentum overscroll; the pull gesture owns the
 * decision while active) and the floating bottom bar's collapse state. The
 * pill reveal is a binary state change scheduled with a fixed pause; a genuine
 * scroll-down during that pause cancels the pending flip. It is a plain factory
 * because the worklet mutates its shared-value inputs; the hook that owns those
 * values only wires it into `useAnimatedScrollHandler`.
 * @param params - Pill shared state, the bar mirrors and the JS setters.
 * @param params.applyBarCollapsed - Reatom action that sets the bar state.
 * @param params.cancelReveal - Drops a pending delayed reveal.
 * @param params.isPullActive - Whether the pull gesture owns the pull phase.
 * @param params.isQueryEmpty - Whether the pill query is empty.
 * @param params.isRevealed - Whether the pill reveal is committed.
 * @param params.isSuspended - Whether bar collapse is suspended.
 * @param params.previousOffset - Direction-fallback mirror of the last offset.
 * @param params.revealAfterDelay - Starts the fixed pause before the reveal.
 * @param params.scrollY - Live list offset shared value.
 * @param params.setVisible - React state setter for the revealed flag.
 * @param params.wasBarCollapsed - Last bar state applied by the worklet.
 * @returns The scroll handler consumed by `useAnimatedScrollHandler`.
 */
export const createPlaylistScrollHandler = ({
  applyBarCollapsed,
  cancelReveal,
  isPullActive,
  isQueryEmpty,
  isRevealed,
  isSuspended,
  previousOffset,
  revealAfterDelay,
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
      isPullGestureActive: isPullActive.value,
      isQueryEmpty: isQueryEmpty.value,
      isRevealed: isRevealed.value,
      offsetY,
      velocity: directionVelocity,
    })

    if (action.type === 'reveal') {
      isRevealed.value = true
      scheduleOnRN(revealAfterDelay)
    } else if (action.type === 'collapse') {
      isRevealed.value = false
      scheduleOnRN(cancelReveal)
      scheduleOnRN(setVisible, false)
    }

    if (isSuspended.value) return

    const nextCollapsed = nextBarCollapsedState(offsetY, wasBarCollapsed.value)
    if (nextCollapsed === null) return

    wasBarCollapsed.value = nextCollapsed
    scheduleOnRN(applyBarCollapsed, nextCollapsed)
  },
})
