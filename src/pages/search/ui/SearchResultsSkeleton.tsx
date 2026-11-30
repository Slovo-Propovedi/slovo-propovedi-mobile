import { StyleSheet, View } from 'react-native'
import { TracksListItem } from 'entities/track-list'
import { ROW_COVER_ALIGNMENT_PADDING } from './rowCoverAlignment'

const SKELETON_ROWS = 6

export const SearchResultsSkeleton = () => (
  <View style={styles.rows} testID='search-results-skeleton'>
    {Array.from({ length: SKELETON_ROWS }, (_, index) => (
      <TracksListItem.Skeleton key={index} />
    ))}
  </View>
)

const styles = StyleSheet.create({
  rows: {
    paddingHorizontal: ROW_COVER_ALIGNMENT_PADDING,
  },
})
