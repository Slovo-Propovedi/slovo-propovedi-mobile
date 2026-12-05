import { type ColorValue, type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native'
import { useTheme } from '../theme/ThemeContext/useTheme'
import { withAlpha } from '../theme/withAlpha'

const BAR_HEIGHT = 2
const TRACK_OPACITY = 0.3
const TRACK_BOTTOM_OFFSET = 4
const TRACK_HORIZONTAL_INSET = 10

export const ProgressBar = ({
  color,
  progress,
  style,
}: {
  /** Palette foreground for a row on a colored background; defaults to the theme. */
  color?: ColorValue
  progress: number
  style?: StyleProp<ViewStyle>
}) => {
  const { currentTheme } = useTheme()
  const clampedProgress = Math.min(Math.max(progress, 0), 1)
  const isPalette = color !== undefined
  // The theme path fades the whole bar through the track's opacity; the palette
  // path keeps the fill at full strength and dims only the track via its alpha.
  const trackColor = isPalette ? withAlpha(color, TRACK_OPACITY) : currentTheme.textMuted
  const fillColor = isPalette ? color : currentTheme.primary

  return (
    <View
      style={[
        styles.track,
        { backgroundColor: trackColor, opacity: isPalette ? 1 : TRACK_OPACITY },
        style,
      ]}
    >
      <View
        style={[styles.fill, { backgroundColor: fillColor, width: `${clampedProgress * 100}%` }]}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  fill: {
    height: '100%',
  },
  track: {
    bottom: TRACK_BOTTOM_OFFSET,
    height: BAR_HEIGHT,
    left: TRACK_HORIZONTAL_INSET,
    position: 'absolute',
    right: TRACK_HORIZONTAL_INSET,
  },
})
