import { type ScrollHandlers, type SharedValue, withTiming } from 'react-native-reanimated'
import { scheduleOnRN } from 'react-native-worklets'
import { nextBarCollapsedState } from 'shared/ui/layout'
import { resolveScrollPillAction } from './searchPillInput'
import { SEARCH_PILL_SETTLE_CONFIG } from './searchPillStretch'

interface PlaylistScrollHandlerParams {
  applyBarCollapsed: (isCollapsed: boolean) => void
  /** Frozen content translation mirror, settled back to rest on a collapse. */
  contentPull: SharedValue<number>
  isPullActive: SharedValue<boolean>
  isQueryEmpty: SharedValue<boolean>
  isRevealed: SharedValue<boolean>
  isSuspended: SharedValue<boolean>
  previousOffset: SharedValue<number>
  /** Rendered pill height mirror, retracted on a genuine collapse. */
  revealHeight: SharedValue<number>
  scrollY: SharedValue<number>
  setVisible: (isVisible: boolean) => void
  wasBarCollapsed: SharedValue<boolean>
}

/**
 * Builds the playlist's single scroll worklet: it drives the search pill's
 * scroll branch (collapse only; the active pull gesture owns the reveal) and
 * the floating bottom bar's collapse state. A genuine scroll-down shrinks an
 * already revealed pill back to zero height and returns the frozen hero and
 * rows to rest, so the field cannot stay up mid-scroll. It is a plain factory
 * because the worklet mutates its shared-value inputs; the hook that owns those
 * values only wires it into `useAnimatedScrollHandler`.
 * @param params - Pill shared state, the bar mirrors and the JS setters.
 * @param params.applyBarCollapsed - Reatom action that sets the bar state.
 * @param params.contentPull - Frozen content translation mirror, settled on collapse.
 * @param params.isPullActive - Whether the pull gesture owns the pull phase.
 * @param params.isQueryEmpty - Whether the pill query is empty.
 * @param params.isRevealed - Whether the pill reveal is committed.
 * @param params.isSuspended - Whether bar collapse is suspended.
 * @param params.previousOffset - Direction-fallback mirror of the last offset.
 * @param params.revealHeight - Rendered pill height mirror.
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
  revealHeight,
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

    if (action.type === 'collapse') {
      isRevealed.value = false
      revealHeight.value = withTiming(0, SEARCH_PILL_SETTLE_CONFIG)
      contentPull.value = withTiming(0, SEARCH_PILL_SETTLE_CONFIG)
      scheduleOnRN(setVisible, false)
    }

    if (isSuspended.value) return

    const nextCollapsed = nextBarCollapsedState(offsetY, wasBarCollapsed.value)
    if (nextCollapsed === null) return

    wasBarCollapsed.value = nextCollapsed
    scheduleOnRN(applyBarCollapsed, nextCollapsed)
  },
})
