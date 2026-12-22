import { type ScrollHandlers, type SharedValue } from 'react-native-reanimated'
import { scheduleOnRN } from 'react-native-worklets'
import { nextBarCollapsedState } from 'shared/ui/layout'
import { collapseSearchPill } from './collapseSearchPill'
import { isScrollDownPastPillBand, resolveScrollPillAction } from './searchPillInput'

interface PlaylistScrollHandlerParams {
  applyBarCollapsed: (isCollapsed: boolean) => void
  /** Frozen content translation mirror, settled back to rest on a collapse. */
  contentPull: SharedValue<number>
  isPillPinned: boolean
  isPullActive: SharedValue<boolean>
  isQueryEmpty: SharedValue<boolean>
  isRevealed: SharedValue<boolean>
  /** Focus mirror of the pill field, cleared by the scroll-down dismissal. */
  isSearchFieldFocused: SharedValue<boolean>
  isSuspended: SharedValue<boolean>
  previousOffset: SharedValue<number>
  /** Rendered pill height mirror, snapped shut on a genuine collapse. */
  revealHeight: SharedValue<number>
  scrollY: SharedValue<number>
  /** Drops the page-level focus flag after a scroll-down dismissal. */
  setSearchFieldFocused: (isFocused: boolean) => void
  setVisible: (isVisible: boolean) => void
  wasBarCollapsed: SharedValue<boolean>
}

/**
 * Builds the playlist's single scroll worklet: it drives the search pill's
 * scroll branch (collapse only; the active pull gesture owns the reveal) and
 * the floating bottom bar's collapse state. A genuine scroll-down hides an
 * already revealed pill at once (no shrink animation) and returns the frozen
 * hero and rows to rest, so the field cannot stay up mid-scroll; it also drops
 * the focused field and its keyboard even while a non-empty query keeps the pill
 * pinned. It is a plain factory because the worklet mutates its shared-value
 * inputs; the hook that owns those values only wires it into
 * `useAnimatedScrollHandler`.
 * @param params - Pill shared state, the bar mirrors and the JS setters.
 * @param params.applyBarCollapsed - Reatom action that sets the bar state.
 * @param params.contentPull - Frozen content translation mirror, settled on collapse.
 * @param params.isPillPinned - Whether the field stays permanently visible.
 * @param params.isPullActive - Whether the pull gesture owns the pull phase.
 * @param params.isQueryEmpty - Whether the pill query is empty.
 * @param params.isRevealed - Whether the pill reveal is committed.
 * @param params.isSearchFieldFocused - Whether the field currently has focus.
 * @param params.isSuspended - Whether bar collapse is suspended.
 * @param params.previousOffset - Direction-fallback mirror of the last offset.
 * @param params.revealHeight - Rendered pill height mirror.
 * @param params.scrollY - Live list offset shared value.
 * @param params.setSearchFieldFocused - Drops the page-level focus flag.
 * @param params.setVisible - React state setter for the revealed flag.
 * @param params.wasBarCollapsed - Last bar state applied by the worklet.
 * @returns The scroll handler consumed by `useAnimatedScrollHandler`.
 */
export const createPlaylistScrollHandler = ({
  applyBarCollapsed,
  contentPull,
  isPillPinned,
  isPullActive,
  isQueryEmpty,
  isRevealed,
  isSearchFieldFocused,
  isSuspended,
  previousOffset,
  revealHeight,
  scrollY,
  setSearchFieldFocused,
  setVisible,
  wasBarCollapsed,
}: PlaylistScrollHandlerParams): ScrollHandlers<Record<string, unknown>> => ({
  onScroll: event => {
    'worklet'
    const rawOffsetY = event.contentOffset?.y
    // A missing/unresolved offset must not leak NaN into the shared mirrors.
    const offsetY = Number.isFinite(rawOffsetY) ? rawOffsetY : previousOffset.value
    const delta = offsetY - previousOffset.value
    // Native reports event velocity; react-native-web usually omits it (or
    // sends 0), so fall back to the consecutive-offset delta.
    const reportedVelocity = event.velocity?.y
    const directionVelocity =
      typeof reportedVelocity === 'number' &&
      Number.isFinite(reportedVelocity) &&
      reportedVelocity !== 0
        ? reportedVelocity
        : delta

    previousOffset.value = offsetY
    scrollY.value = offsetY

    const isScrollDown = isScrollDownPastPillBand({
      isPullGestureActive: isPullActive.value,
      offsetY,
      velocity: directionVelocity,
    })
    const action = resolveScrollPillAction({
      isPullGestureActive: isPullActive.value,
      isQueryEmpty: isQueryEmpty.value,
      isRevealed: isRevealed.value,
      offsetY,
      velocity: directionVelocity,
    })

    if (action.type === 'collapse' && !isPillPinned) {
      collapseSearchPill({ contentPull, isRevealed, revealHeight })
      scheduleOnRN(setVisible, false)
    }

    // The user scrolled down while typing: the keyboard must go away even when
    // a non-empty query keeps the pill pinned. The mirror flips first so the
    // remaining scroll frames of this gesture cannot re-schedule the dismissal.
    if (isScrollDown && isSearchFieldFocused.value) {
      isSearchFieldFocused.value = false
      scheduleOnRN(setSearchFieldFocused, false)
    }

    if (isSuspended.value) return

    const nextCollapsed = nextBarCollapsedState(offsetY, wasBarCollapsed.value)
    if (nextCollapsed === null) return

    wasBarCollapsed.value = nextCollapsed
    scheduleOnRN(applyBarCollapsed, nextCollapsed)
  },
})
