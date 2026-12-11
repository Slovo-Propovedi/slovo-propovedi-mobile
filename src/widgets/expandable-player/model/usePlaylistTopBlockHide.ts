import { useState } from 'react'
import { type SharedValue, useAnimatedReaction, useAnimatedStyle } from 'react-native-reanimated'
import { scheduleOnRN } from 'react-native-worklets'
import {
  getPlaylistTopBlockMotion,
  isPlaylistTopBlockHidden,
} from '../lib/getPlaylistTopBlockMotion'

/**
 * Scroll-driven hide of the inline queue's top chrome: an animated fade/lift
 * pose plus the JS mirror of the fully-hidden state that gates touches.
 *
 * The pose is a pure function of the list offset on the UI thread, so scrolling
 * never re-renders; the only React update is the one-off crossing of the hidden
 * threshold.
 * @param scrollY - Live vertical offset of the inline queue list.
 * @param enabled - Whether the hide applies (list mode); otherwise the block stays visible.
 */
export const usePlaylistTopBlockHide = (scrollY: SharedValue<number>, enabled: boolean) => {
  const [isHidden, setIsHidden] = useState(false)

  const style = useAnimatedStyle(() => {
    if (!enabled) return { opacity: 1, transform: [{ translateY: 0 }] }

    const { opacity, translateY } = getPlaylistTopBlockMotion(scrollY.value)

    return { opacity, transform: [{ translateY }] }
  })

  useAnimatedReaction(
    () => enabled && isPlaylistTopBlockHidden(scrollY.value),
    (hidden, previous) => {
      if (hidden === previous) return
      scheduleOnRN(setIsHidden, hidden)
    },
    [enabled],
  )

  return { isHidden, style }
}
