import { useAction, useAtom } from '@reatom/npm-react'
import { useEffect, useState } from 'react'
import { useWindowDimensions } from 'react-native'
import { useAnimatedScrollHandler, useSharedValue } from 'react-native-reanimated'
import { useIsBarCollapseSuspended } from 'features/sermon-search/@x/suspension'
import { useNonTouchPlatform } from 'shared/lib/tv'
import { setBarCollapsed, useOrientationInsets } from 'shared/ui/layout'
import {
  playlistSearchFieldFocusedAtom,
  playlistSearchQueryAtom,
  setPlaylistSearchFieldFocused,
} from '../model'
import { createPlaylistScrollHandler } from './createPlaylistScrollHandler'
import { SEARCH_PILL_HEIGHT } from './searchPillStretch'
import { useBooleanMirror } from './useBooleanMirror'
import { useCollapsePillOnEmpty } from './useCollapsePillOnEmpty'
import { type UseCollapsingHeaderResult } from './useCollapsingHeader.types'
import { useFrozenCoverHeight } from './useFrozenCoverHeight'
import { useImperativeSearchReveal } from './useImperativeSearchReveal'
import { usePlaylistPullGesture } from './usePlaylistPullGesture'

/**
 * Header height and the pull-to-reveal shared state of the playlist screen.
 * @param reserve - Full pill occupied height: the cover reserve and pull ceiling.
 * @param isListEmpty - Whether the playlist has no sermons; search is off then.
 * @returns Cover height, the pull/scrolled shared values and the visible flag.
 */
export const useCollapsingHeader = (
  reserve: number,
  isListEmpty: boolean,
): UseCollapsingHeaderResult => {
  const scrollY = useSharedValue(0)
  const contentPull = useSharedValue(0)
  const { height: windowHeight, width: windowWidth } = useWindowDimensions()
  const { bottom, top } = useOrientationInsets()
  const applyBarCollapsed = useAction(setBarCollapsed)
  const setSearchFieldFocused = useAction(setPlaylistSearchFieldFocused)
  const isSuspended = useIsBarCollapseSuspended()
  const isSuspendedSv = useBooleanMirror(isSuspended)
  const wasBarCollapsedSv = useSharedValue(false)

  const [searchQuery] = useAtom(playlistSearchQueryAtom)
  const [isFieldFocused] = useAtom(playlistSearchFieldFocusedAtom)
  const isSearchQueryEmptySv = useBooleanMirror(searchQuery.trim().length === 0)
  const isSearchFieldFocused = useBooleanMirror(isFieldFocused)
  // Non-touch platforms keep the field permanently visible in its slot; the
  // reveal state machine still runs for focus/cycle wiring and touch devices.
  const isPillPinned = useNonTouchPlatform() && !isListEmpty
  // Only touch reveals set the visible flag; the pinned field derives visible from isPillPinned.
  const [isSearchVisibleState, setIsSearchVisibleState] = useState(false)
  const isRevealedSv = useSharedValue(isPillPinned)
  const revealHeight = useSharedValue(isPillPinned ? SEARCH_PILL_HEIGHT : 0)
  const isPullGestureActiveSv = useSharedValue(false)
  const previousOffsetSv = useSharedValue(0)
  const touchStartYSv = useSharedValue(0)

  const headerImageHeight = useFrozenCoverHeight(windowWidth, windowHeight, top, bottom)
  // Re-pins/collapses live on media or list changes in both directions.
  useEffect(() => {
    isRevealedSv.value = isPillPinned
    revealHeight.value = isPillPinned ? SEARCH_PILL_HEIGHT : 0
    if (!isPillPinned) contentPull.value = 0
  }, [contentPull, isPillPinned, isRevealedSv, revealHeight])

  const isListEmptySv = useCollapsePillOnEmpty({
    contentPull,
    isListEmpty,
    isPillPinned,
    isRevealed: isRevealedSv,
    revealHeight,
    setVisible: setIsSearchVisibleState,
  })

  const pullGesture = usePlaylistPullGesture({
    contentPull,
    isListEmpty: isListEmptySv,
    isPullActive: isPullGestureActiveSv,
    isRevealed: isRevealedSv,
    previousOffset: previousOffsetSv,
    reserve,
    revealHeight,
    scrollY,
    setVisible: setIsSearchVisibleState,
    touchStartY: touchStartYSv,
  })

  const scrollHandler = useAnimatedScrollHandler(
    createPlaylistScrollHandler({
      applyBarCollapsed,
      contentPull,
      isPillPinned,
      isPullActive: isPullGestureActiveSv,
      isQueryEmpty: isSearchQueryEmptySv,
      isRevealed: isRevealedSv,
      isSearchFieldFocused,
      isSuspended: isSuspendedSv,
      previousOffset: previousOffsetSv,
      revealHeight,
      scrollY,
      setSearchFieldFocused,
      setVisible: setIsSearchVisibleState,
      wasBarCollapsed: wasBarCollapsedSv,
    }),
  )

  // Imperative reveal/collapse, the keyboard, D-pad and Back entry points: the
  // pull gesture keeps its own touch path, and a programmatic open never pulls
  // the content.
  const { closeSearch, openSearch } = useImperativeSearchReveal({
    contentPull,
    isListEmpty,
    isPillPinned,
    isRevealed: isRevealedSv,
    revealHeight,
    setVisible: setIsSearchVisibleState,
  })

  return {
    closeSearch,
    contentPull,
    headerImageHeight,
    isSearchFieldFocused,
    isSearchVisible: isPillPinned || isSearchVisibleState,
    openSearch,
    pullGesture,
    revealHeight,
    scrollHandler,
    scrollY,
  }
}
