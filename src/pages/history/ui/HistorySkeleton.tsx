import { type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native'
import { TracksListSkeleton } from 'entities/track-list'
import { INDENTS } from 'shared/ui/theme'

const styles = StyleSheet.create({
  skeletonList: {
    paddingTop: INDENTS.low,
  },
  skeletonRow: {
    marginHorizontal: INDENTS.medium,
  },
})

// Плейсхолдер списка истории до первой загрузки.
export const HistorySkeleton = ({ containerStyle }: { containerStyle: StyleProp<ViewStyle> }) => (
  <View style={containerStyle}>
    <View style={styles.skeletonList}>
      <TracksListSkeleton rowStyle={styles.skeletonRow} />
    </View>
  </View>
)
