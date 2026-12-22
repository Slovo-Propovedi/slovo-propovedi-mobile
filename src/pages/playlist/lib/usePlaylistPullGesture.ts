import { useMemo } from 'react'
import { type SharedValue } from 'react-native-reanimated'
import { createPullRevealGesture } from './createPullRevealGesture'

interface PlaylistPullGestureParams {
  contentPull: SharedValue<number>
  isListEmpty: SharedValue<boolean>
  isPullActive: SharedValue<boolean>
  isRevealed: SharedValue<boolean>
  previousOffset: SharedValue<number>
  reserve: number
  revealHeight: SharedValue<number>
  scrollY: SharedValue<number>
  setVisible: (isVisible: boolean) => void
  touchStartY: SharedValue<number>
}

/**
 * Memoized pull-to-reveal pan gesture of the playlist search pill.
 * @param params - Pill shared state and the JS-side visible flag setter.
 * @param params.contentPull - Downward content translation driven by the pull.
 * @param params.isListEmpty - Whether the playlist has no sermons; blocks the pull.
 * @param params.isPullActive - Set while the gesture owns the pull phase.
 * @param params.isRevealed - Whether the pill reveal is committed.
 * @param params.previousOffset - Scroll bookkeeping mirror kept fresh.
 * @param params.reserve - Cover top reserve, capping the content translation.
 * @param params.revealHeight - Rendered pill height, grown on completion.
 * @param params.scrollY - Live list offset read on the UI thread.
 * @param params.setVisible - JS-side visible flag setter.
 * @param params.touchStartY - Absolute Y of the touch-down, per gesture.
 * @returns The pan gesture to attach over the scrolling list.
 */
export const usePlaylistPullGesture = ({
  contentPull,
  isListEmpty,
  isPullActive,
  isRevealed,
  previousOffset,
  reserve,
  revealHeight,
  scrollY,
  setVisible,
  touchStartY,
}: PlaylistPullGestureParams) =>
  useMemo(
    () =>
      createPullRevealGesture({
        contentPull,
        isListEmpty,
        isPullActive,
        isRevealed,
        previousOffset,
        reserve,
        revealHeight,
        scrollY,
        setVisible,
        touchStartY,
      }),
    [
      contentPull,
      isListEmpty,
      isPullActive,
      isRevealed,
      previousOffset,
      reserve,
      revealHeight,
      scrollY,
      setVisible,
      touchStartY,
    ],
  )
