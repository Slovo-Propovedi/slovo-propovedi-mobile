import { useAction, useAtom } from '@reatom/npm-react'
import { useEffect, useState } from 'react'
import { useWindowDimensions } from 'react-native'
import {
  type SharedValue,
  useAnimatedScrollHandler,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated'
import { scheduleOnRN } from 'react-native-worklets'
import { useIsBarCollapseSuspended } from 'features/sermon-search/@x/suspension'
import { nextBarCollapsedState, setBarCollapsed } from 'shared/ui/layout'
import { playlistSearchQueryAtom } from '../model'
import {
  getSearchPillStretch,
  SEARCH_PILL_HEIGHT,
  SEARCH_PILL_REVEAL_THRESHOLD,
} from './searchPillStretch'

// The cover keeps the proportions of an average phone on larger screens and
// shrinks with the viewport on smaller ones.
const REFERENCE_SCREEN_HEIGHT = 900
// Cover height is half of the (capped) viewport height.
const BASE_IMAGE_HEIGHT_RATIO = 0.5
// Once revealed, the pill retracts when the list scrolls down past this band;
// the rubber-band settle back to 0 stays inside it.
const SEARCH_PILL_HIDE_OFFSET = 8
const SEARCH_PILL_SPRING = { damping: 18, stiffness: 220 }

interface UseCollapsingHeaderResult {
  headerImageHeight: number
  /** Fully revealed: the only state where the pill accepts touches. */
  isSearchVisible: boolean
  scrollHandler: ReturnType<typeof useAnimatedScrollHandler>
  scrollY: SharedValue<number>
  /** Exposed pill height (dp) driven directly by the overscroll pull. */
  searchPillExposed: SharedValue<number>
}

export const useCollapsingHeader = (): UseCollapsingHeaderResult => {
  const scrollY = useSharedValue(0)
  const { height: windowHeight } = useWindowDimensions()
  // The same scroll handler also drives the floating bottom bar, so the list
  // keeps a single worklet instead of stacking a second scroll handler.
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

  const headerImageHeight =
    Math.min(windowHeight, REFERENCE_SCREEN_HEIGHT) * BASE_IMAGE_HEIGHT_RATIO

  useEffect(() => {
    isSuspendedSv.value = isSuspended
  }, [isSuspended, isSuspendedSv])

  useEffect(() => {
    isSearchQueryEmptySv.value = isSearchQueryEmpty
  }, [isSearchQueryEmpty, isSearchQueryEmptySv])

  const scrollHandler = useAnimatedScrollHandler({
    onScroll: event => {
      scrollY.value = event.contentOffset.y
      const offsetY = event.contentOffset.y
      const pull = -offsetY

      // Search pill taffy: the exposed height follows the overscroll directly
      // (damped), the threshold crossing releases it with a spring, and a
      // release below the threshold springs it back out of view.
      if (pull > 0) {
        if (!isRevealedSv.value) {
          searchPillExposed.value = getSearchPillStretch(pull)

          if (pull >= SEARCH_PILL_REVEAL_THRESHOLD) {
            isRevealedSv.value = true
            searchPillExposed.value = withSpring(SEARCH_PILL_HEIGHT, SEARCH_PILL_SPRING)
            scheduleOnRN(setIsSearchVisible, true)
          }
        }
      } else if (isRevealedSv.value) {
        // A non-empty query pins the pill: it only retracts once cleared and
        // the list scrolls down again.
        if (offsetY > SEARCH_PILL_HIDE_OFFSET && isSearchQueryEmptySv.value) {
          isRevealedSv.value = false
          searchPillExposed.value = withSpring(0, SEARCH_PILL_SPRING)
          scheduleOnRN(setIsSearchVisible, false)
        }
      } else if (searchPillExposed.value > 0)
        searchPillExposed.value = withSpring(0, SEARCH_PILL_SPRING)

      if (isSuspendedSv.value) return

      const nextCollapsed = nextBarCollapsedState(event.contentOffset.y, wasBarCollapsedSv.value)
      if (nextCollapsed === null) return

      wasBarCollapsedSv.value = nextCollapsed
      scheduleOnRN(applyBarCollapsed, nextCollapsed)
    },
  })

  return {
    headerImageHeight,
    isSearchVisible,
    scrollHandler,
    scrollY,
    searchPillExposed,
  }
}
