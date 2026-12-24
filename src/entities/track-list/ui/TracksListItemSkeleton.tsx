import { type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native'
import Animated from 'react-native-reanimated'
import { getListRowContentInset } from 'shared/ui'
import { useSkeletonPulse } from 'shared/ui/skeleton/useSkeletonPulse'
import { FONT_SIZES, INDENTS, RADIUSES, useTheme } from 'shared/ui/theme'
import { DEFAULT_ROW_GUTTER, TRACK_LIST_ITEM_SIZES } from './styles'

export const TracksListItemSkeleton = ({
  rowGutter,
  style,
}: {
  rowGutter?: number
  style?: StyleProp<ViewStyle>
}) => {
  const { currentTheme } = useTheme()
  const { pulseStyle } = useSkeletonPulse()
  const gutter = rowGutter ?? DEFAULT_ROW_GUTTER

  return (
    <Animated.View
      testID='tracks-list-item-skeleton'
      style={[
        style,
        styles.card,
        { paddingHorizontal: getListRowContentInset(gutter) },
        pulseStyle,
        { pointerEvents: 'none' },
      ]}
    >
      <View style={[styles.art, { backgroundColor: currentTheme.card }]} />
      <View style={styles.textColumn}>
        <View style={[styles.titleBar, { backgroundColor: currentTheme.card }]} />
        <View style={[styles.subtitleBar, { backgroundColor: currentTheme.card }]} />
      </View>
    </Animated.View>
  )
}

const styles = StyleSheet.create({
  art: {
    borderRadius: RADIUSES.low,
    height: TRACK_LIST_ITEM_SIZES.albumArtSize,
    marginRight: INDENTS.middle,
    width: TRACK_LIST_ITEM_SIZES.albumArtSize,
  },
  card: {
    alignItems: 'center',
    flexDirection: 'row',
    paddingVertical: INDENTS.middle,
  },
  subtitleBar: {
    borderRadius: RADIUSES.low,
    height: FONT_SIZES.base,
    marginTop: INDENTS.lowest,
    width: '40%',
  },
  textColumn: {
    flex: 1,
    justifyContent: 'center',
  },
  titleBar: {
    borderRadius: RADIUSES.low,
    height: FONT_SIZES.md,
    width: '60%',
  },
})
