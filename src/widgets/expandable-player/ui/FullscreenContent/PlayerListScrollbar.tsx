import { Platform, StyleSheet, View } from 'react-native'
import Animated, { type SharedValue, useAnimatedStyle } from 'react-native-reanimated'
import { COLORS } from 'shared/ui/theme'
import { getListScrollbarThumbStyle } from '../../lib/getListScrollbarThumbStyle'

const SCROLLBAR_THICKNESS = 4

/**
 * Custom white scrollbar of the fullscreen queue and history lists on Android:
 * the native indicator is not themeable there (`indicatorStyle` is iOS-only in
 * this React Native version), so the lists suppress the black system bar and
 * paint this thumb from the same live scroll offset.
 * @param root0 - Scrollbar props.
 * @param root0.contentHeight - Measured scroll content height in dp.
 * @param root0.inverted - Whether the list is the inverted history list.
 * @param root0.scrollY - Live scroll offset.
 * @param root0.top - Track top inset inside the list container.
 * @param root0.viewportHeight - Measured list viewport height in dp.
 */
export const PlayerListScrollbar = ({
  contentHeight,
  inverted = false,
  scrollY,
  top = 0,
  viewportHeight,
}: {
  contentHeight: number
  inverted?: boolean
  scrollY: SharedValue<number>
  top?: number
  viewportHeight: number
}) => {
  const thumbStyle = useAnimatedStyle(() => {
    const thumb = getListScrollbarThumbStyle({
      contentHeight,
      inverted,
      scrollY: scrollY.value,
      viewportHeight,
    })

    return {
      height: thumb.height,
      opacity: thumb.opacity,
      transform: [{ translateY: thumb.translateY }],
    }
  })

  if (Platform.OS !== 'android') return null

  return (
    <View pointerEvents='none' style={[styles.track, { top }]}>
      <Animated.View testID='player-list-scrollbar' style={[styles.thumb, thumbStyle]} />
    </View>
  )
}

const styles = StyleSheet.create({
  thumb: {
    backgroundColor: COLORS.white,
    borderRadius: SCROLLBAR_THICKNESS / 2,
    width: SCROLLBAR_THICKNESS,
  },
  track: {
    bottom: 0,
    position: 'absolute',
    right: 2,
    width: SCROLLBAR_THICKNESS,
  },
})
