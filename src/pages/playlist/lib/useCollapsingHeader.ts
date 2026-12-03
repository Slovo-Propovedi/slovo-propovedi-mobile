import { useAction, useAtom } from '@reatom/npm-react'
import { useMemo, useState } from 'react'
import { useWindowDimensions } from 'react-native'
import { type SharedValue, useAnimatedScrollHandler, useSharedValue } from 'react-native-reanimated'
import { useIsBarCollapseSuspended } from 'features/sermon-search/@x/suspension'
import { setBarCollapsed, useOrientationInsets } from 'shared/ui/layout'
import {
  playlistSearchFieldFocusedAtom,
  playlistSearchQueryAtom,
  setPlaylistSearchFieldFocused,
} from '../model'
import { createPlaylistScrollHandler } from './createPlaylistScrollHandler'
import { createPullRevealGesture } from './createPullRevealGesture'
import { useBooleanMirror } from './useBooleanMirror'
import { useCollapsePillOnEmpty } from './useCollapsePillOnEmpty'
import { useFrozenCoverHeight } from './useFrozenCoverHeight'

interface UseCollapsingHeaderResult {
  /** Downward content translation while the user pulls at the top. */
  contentPull: SharedValue<number>
  headerImageHeight: number
  /** Focus mirror the pill field writes and the scroll handler clears. */
  isSearchFieldFocused: SharedValue<boolean>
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
  const revealHeight = useSharedValue(0)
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
  const [isSearchVisible, setIsSearchVisible] = useState(false)
  const isRevealedSv = useSharedValue(false)
  const isPullGestureActiveSv = useSharedValue(false)
  const previousOffsetSv = useSharedValue(0)
  const touchStartYSv = useSharedValue(0)

  const headerImageHeight = useFrozenCoverHeight(windowWidth, windowHeight, top, bottom)
  const isListEmptySv = useCollapsePillOnEmpty({
    contentPull,
    isListEmpty,
    isRevealed: isRevealedSv,
    revealHeight,
    setVisible: setIsSearchVisible,
  })

  const pullGesture = useMemo(
    () =>
      createPullRevealGesture({
        contentPull,
        isListEmpty: isListEmptySv,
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
      isListEmptySv,
      isPullGestureActiveSv,
      isRevealedSv,
      previousOffsetSv,
      reserve,
      revealHeight,
      scrollY,
      setIsSearchVisible,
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
      isSearchFieldFocused,
      isSuspended: isSuspendedSv,
      previousOffset: previousOffsetSv,
      revealHeight,
      scrollY,
      setSearchFieldFocused,
      setVisible: setIsSearchVisible,
      wasBarCollapsed: wasBarCollapsedSv,
    }),
  )

  return {
    contentPull,
    headerImageHeight,
    isSearchFieldFocused,
    isSearchVisible,
    pullGesture,
    revealHeight,
    scrollHandler,
    scrollY,
  }
}
