import { View } from 'react-native'
import { TracksListSkeleton } from 'entities/track-list'

const SKELETON_ROWS = 6

// Skeleton rows carry the same 12pt gutter margin as the real rows, so the
// wrapper adds no horizontal padding of its own.
export const SearchResultsSkeleton = () => (
  <View testID='search-results-skeleton'>
    <TracksListSkeleton rowCount={SKELETON_ROWS} />
  </View>
)
