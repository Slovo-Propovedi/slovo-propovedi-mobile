import { useAction, useAtom } from '@reatom/npm-react'
import { useEffect, useMemo, useState } from 'react'
import { useWindowDimensions } from 'react-native'
import { type SharedValue, useAnimatedScrollHandler, useSharedValue } from 'react-native-reanimated'
import { useIsBarCollapseSuspended } from 'features/sermon-search/@x/suspension'
import { setBarCollapsed, useOrientationInsets } from 'shared/ui/layout'
import { playlistSearchQueryAtom } from '../model'
import { createPlaylistScrollHandler } from './createPlaylistScrollHandler'
import { createPullRevealGesture } from './createPullRevealGesture'

// Cover height tracks the visible content area but never outgrows the ceiling:
// on large screens the cap keeps the hero proportional, on small ones the cover
// shrinks with the viewport.
const MAX_IMAGE_HEIGHT = 600
// Cover height is 65% of the visible content area.
const BASE_IMAGE_HEIGHT_RATIO = 0.65

interface UseCollapsingHeaderResult {
  /** Downward content translation while the user pulls at the top. */
  contentPull: SharedValue<number>
  headerImageHeight: number
  /** Fully revealed: the only state where the pill accepts touches. */
  isSearchVisible: boolean
  /** Pan over the list that measures the pull-to-reveal at the top. */
  pullGesture: ReturnType<typeof createPullRevealGesture>
  /** Rendered height of the pill: 0 hidden, animated to full on completion. */
  revealHeight: SharedValue<number>
  scrollHandler: ReturnType<typeof useAnimatedScrollHandler>
  scrollY: SharedValue<number>
}

/**
 * Header height and the pull-to-reveal shared state of the playlist screen.
 * @param reserve - Full pill occupied height: the cover top reserve and the
 *   content translation ceiling.
 * @returns Cover height, the pull/scrolled shared values and the visible flag.
 */
export const useCollapsingHeader = (reserve: number): UseCollapsingHeaderResult => {
  const scrollY = useSharedValue(0)
  const contentPull = useSharedValue(0)
  const revealHeight = useSharedValue(0)
  const { height: windowHeight } = useWindowDimensions()
  // The window includes the system bars; the cover is 65% of what the user
  // actually sees. The cached inset delivery paints the real value on the first
  // commit (no measure-then-correct jump).
  const { bottom, top } = useOrientationInsets()
  const applyBarCollapsed = useAction(setBarCollapsed)
  const isSuspended = useIsBarCollapseSuspended()
  const isSuspendedSv = useSharedValue(isSuspended)
  const wasBarCollapsedSv = useSharedValue(false)

  const [searchQuery] = useAtom(playlistSearchQueryAtom)
  const isSearchQueryEmpty = searchQuery.trim().length === 0
  const isSearchQueryEmptySv = useSharedValue(isSearchQueryEmpty)
  const [isSearchVisible, setIsSearchVisible] = useState(false)
  const isRevealedSv = useSharedValue(false)
  // The pull gesture owns the decision while active; the scroll worklet reads
  // this to stay out of the way. `previousOffsetSv` keeps the direction
  // fallback fresh across the handoff.
  const isPullGestureActiveSv = useSharedValue(false)
  const previousOffsetSv = useSharedValue(0)
  const touchStartYSv = useSharedValue(0)

  const visibleHeight = Math.max(windowHeight - top - bottom, 0)
  const headerImageHeight = Math.min(visibleHeight * BASE_IMAGE_HEIGHT_RATIO, MAX_IMAGE_HEIGHT)

  const pullGesture = useMemo(
    () =>
      createPullRevealGesture({
        contentPull,
        isPullActive: isPullGestureActiveSv,
        isRevealed: isRevealedSv,
        previousOffset: previousOffsetSv,
        reserve,
        revealHeight,
        scrollY,
        setVisible: setIsSearchVisible,
        touchStartY: touchStartYSv,
      }),
    [
      contentPull,
      isPullGestureActiveSv,
      isRevealedSv,
      previousOffsetSv,
      reserve,
      revealHeight,
      scrollY,
      touchStartYSv,
    ],
  )

  const scrollHandler = useAnimatedScrollHandler(
    createPlaylistScrollHandler({
      applyBarCollapsed,
      contentPull,
      isPullActive: isPullGestureActiveSv,
      isQueryEmpty: isSearchQueryEmptySv,
      isRevealed: isRevealedSv,
      isSuspended: isSuspendedSv,
      previousOffset: previousOffsetSv,
      revealHeight,
      scrollY,
      setVisible: setIsSearchVisible,
      wasBarCollapsed: wasBarCollapsedSv,
    }),
  )

  useEffect(() => {
    isSuspendedSv.value = isSuspended
  }, [isSuspended, isSuspendedSv])

  useEffect(() => {
    isSearchQueryEmptySv.value = isSearchQueryEmpty
  }, [isSearchQueryEmpty, isSearchQueryEmptySv])

  return {
    contentPull,
    headerImageHeight,
    isSearchVisible,
    pullGesture,
    revealHeight,
    scrollHandler,
    scrollY,
  }
}
