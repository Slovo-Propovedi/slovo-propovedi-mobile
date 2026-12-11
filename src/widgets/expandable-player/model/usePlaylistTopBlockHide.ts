import { useState } from 'react'
import {
  type SharedValue,
  useAnimatedReaction,
  useAnimatedStyle,
  useReducedMotion,
} from 'react-native-reanimated'
import { scheduleOnRN } from 'react-native-worklets'
import {
  getPlaylistTopBlockMotion,
  isPlaylistTopBlockHidden,
} from '../lib/getPlaylistTopBlockMotion'

/**
 * Scroll-driven hide of the inline queue's compact cover row: an opacity pose
 * for the row, an upward slide for the overlay that also carries the playlist
 * header, and the JS mirror of the touch-gating state.
 *
 * Both poses are pure functions of the list offset on the UI thread, so scrolling
 * never re-renders; the only React update is the one-off crossing of the touch
 * gate. The window is the row's measured height, so the row leaves in lockstep
 * with the list. Reduced motion keeps the fade and drops the slide.
 * @param scrollY - Live vertical offset of the inline queue list.
 * @param compactRowHeight - Measured compact row height; also the motion window.
 */
export const usePlaylistTopBlockHide = (scrollY: SharedValue<number>, compactRowHeight: number) => {
  const [isHidden, setIsHidden] = useState(false)
  const reducedMotion = useReducedMotion()

  const compactStyle = useAnimatedStyle(() => {
    const { compactOpacity } = getPlaylistTopBlockMotion(
      scrollY.value,
      compactRowHeight,
      reducedMotion,
    )

    return { opacity: compactOpacity }
  })

  const overlayStyle = useAnimatedStyle(() => {
    const { overlayTranslateY } = getPlaylistTopBlockMotion(
      scrollY.value,
      compactRowHeight,
      reducedMotion,
    )

    return { transform: [{ translateY: overlayTranslateY }] }
  })

  useAnimatedReaction(
    () => isPlaylistTopBlockHidden(scrollY.value, compactRowHeight),
    (hidden, previous) => {
      if (hidden === previous) return
      scheduleOnRN(setIsHidden, hidden)
    },
    [compactRowHeight],
  )

  return { compactStyle, isHidden, overlayStyle }
}
