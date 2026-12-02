import { useAction, useAtom } from '@reatom/npm-react'
import { useEffect, useMemo, useState } from 'react'
import { useWindowDimensions } from 'react-native'
import { type SharedValue, useAnimatedScrollHandler, useSharedValue } from 'react-native-reanimated'
import { useIsBarCollapseSuspended } from 'features/sermon-search/@x/suspension'
import { setBarCollapsed, useOrientationInsets } from 'shared/ui/layout'
import { playlistSearchQueryAtom } from '../model'
import { createPlaylistScrollHandler } from './createPlaylistScrollHandler'
import { createPullRevealGesture } from './createPullRevealGesture'

// The cover keeps the proportions of an average phone on larger screens and
// shrinks with the viewport on smaller ones.
const REFERENCE_SCREEN_HEIGHT = 900
// Cover height is half of the (capped) viewport height.
const BASE_IMAGE_HEIGHT_RATIO = 0.5

interface UseCollapsingHeaderResult {
  headerImageHeight: number
  /** Fully revealed: the only state where the pill accepts touches. */
  isSearchVisible: boolean
  /** Pan over the list that owns the pull-to-reveal phase at the top. */
  pullGesture: ReturnType<typeof createPullRevealGesture>
  scrollHandler: ReturnType<typeof useAnimatedScrollHandler>
  scrollY: SharedValue<number>
  /** Exposed pill height (dp) driven by the pull gesture or overscroll. */
  searchPillExposed: SharedValue<number>
}

export const useCollapsingHeader = (): UseCollapsingHeaderResult => {
  const scrollY = useSharedValue(0)
  const { height: windowHeight } = useWindowDimensions()
  // The window includes the system bars; the cover is half of what the user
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
  const searchPillExposed = useSharedValue(0)
  // The pull gesture owns the stretch while active; the scroll worklet reads
  // this to stay out of the way. `previousOffsetSv` keeps the direction
  // fallback fresh across the handoff.
  const isPullGestureActiveSv = useSharedValue(false)
  const previousOffsetSv = useSharedValue(0)
  const touchStartYSv = useSharedValue(0)

  const visibleHeight = Math.max(windowHeight - top - bottom, 0)
  const headerImageHeight =
    Math.min(visibleHeight, REFERENCE_SCREEN_HEIGHT) * BASE_IMAGE_HEIGHT_RATIO

  const pullGesture = useMemo(
    () =>
      createPullRevealGesture({
        exposed: searchPillExposed,
        isPullActive: isPullGestureActiveSv,
        isRevealed: isRevealedSv,
        previousOffset: previousOffsetSv,
        scrollY,
        setVisible: setIsSearchVisible,
        touchStartY: touchStartYSv,
      }),
    [
      isPullGestureActiveSv,
      isRevealedSv,
      previousOffsetSv,
      scrollY,
      searchPillExposed,
      touchStartYSv,
    ],
  )

  const scrollHandler = useAnimatedScrollHandler(
    createPlaylistScrollHandler({
      applyBarCollapsed,
      exposed: searchPillExposed,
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

  return {
    headerImageHeight,
    isSearchVisible,
    pullGesture,
    scrollHandler,
    scrollY,
    searchPillExposed,
  }
}
