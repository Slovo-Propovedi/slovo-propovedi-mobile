import { useState } from 'react'
import { type SharedValue, useAnimatedReaction, useAnimatedStyle } from 'react-native-reanimated'
import { scheduleOnRN } from 'react-native-worklets'
import {
  getPlaylistTopBlockMotion,
  isPlaylistTopBlockHidden,
} from '../lib/getPlaylistTopBlockMotion'

/**
 * Scroll-driven motion of the inline queue's compact cover row: the row slides
 * up 1:1 with the list (so it passes under the panel clip), the header+list
 * block follows by the same offset until it pins, and the JS mirror of the
 * touch gate flips once the row is gone.
 *
 * Both poses are pure functions of the list offset on the UI thread, so scrolling
 * never re-renders; the only React update is the one-off crossing of the touch
 * gate. There is no opacity ramp — the row is real clipped content, not a fade.
 * @param scrollY - Live vertical offset of the inline queue list.
 * @param compactRowHeight - Measured compact row height; also the motion window.
 */
export const usePlaylistTopBlockHide = (scrollY: SharedValue<number>, compactRowHeight: number) => {
  const [isHidden, setIsHidden] = useState(false)

  const compactStyle = useAnimatedStyle(() => {
    const { compactTranslateY } = getPlaylistTopBlockMotion(scrollY.value, compactRowHeight)

    return { transform: [{ translateY: compactTranslateY }] }
  })

  const overlayStyle = useAnimatedStyle(() => {
    const { overlayTranslateY } = getPlaylistTopBlockMotion(scrollY.value, compactRowHeight)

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
