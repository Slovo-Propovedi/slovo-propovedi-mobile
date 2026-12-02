import { useAction, useAtom } from '@reatom/npm-react'
import { useEffect, useMemo, useState } from 'react'
import { useWindowDimensions } from 'react-native'
import { type SharedValue, useAnimatedScrollHandler, useSharedValue } from 'react-native-reanimated'
import { useIsBarCollapseSuspended } from 'features/sermon-search/@x/suspension'
import { setBarCollapsed, useOrientationInsets } from 'shared/ui/layout'
import { playlistSearchQueryAtom } from '../model'
import { createPlaylistScrollHandler } from './createPlaylistScrollHandler'
import { createPullRevealGesture } from './createPullRevealGesture'
import { useSearchPillReveal } from './useSearchPillReveal'

// Cover height tracks the visible content area but never outgrows the ceiling:
// on large screens the cap keeps the hero proportional, on small ones the cover
// shrinks with the viewport.
const MAX_IMAGE_HEIGHT = 500
// Cover height is 55% of the visible content area.
const BASE_IMAGE_HEIGHT_RATIO = 0.55

interface UseCollapsingHeaderResult {
  headerImageHeight: number
  /** Fully revealed: the only state where the pill accepts touches. */
  isSearchVisible: boolean
  /** Pan over the list that measures the pull-to-reveal at the top. */
  pullGesture: ReturnType<typeof createPullRevealGesture>
  scrollHandler: ReturnType<typeof useAnimatedScrollHandler>
  scrollY: SharedValue<number>
}

export const useCollapsingHeader = (): UseCollapsingHeaderResult => {
  const scrollY = useSharedValue(0)
  const { height: windowHeight } = useWindowDimensions()
  // The window includes the system bars; the cover is 55% of what the user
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
  const { cancelReveal, revealAfterDelay } = useSearchPillReveal(setIsSearchVisible)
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
        isPullActive: isPullGestureActiveSv,
        isRevealed: isRevealedSv,
        previousOffset: previousOffsetSv,
        revealAfterDelay,
        scrollY,
        touchStartY: touchStartYSv,
      }),
    [
      isPullGestureActiveSv,
      isRevealedSv,
      previousOffsetSv,
      revealAfterDelay,
      scrollY,
      touchStartYSv,
    ],
  )

  const scrollHandler = useAnimatedScrollHandler(
    createPlaylistScrollHandler({
      applyBarCollapsed,
      cancelReveal,
      isPullActive: isPullGestureActiveSv,
      isQueryEmpty: isSearchQueryEmptySv,
      isRevealed: isRevealedSv,
      isSuspended: isSuspendedSv,
      previousOffset: previousOffsetSv,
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

  return { headerImageHeight, isSearchVisible, pullGesture, scrollHandler, scrollY }
}
