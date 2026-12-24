import { View } from 'react-native'
import { TracksListSkeleton } from 'entities/track-list'

const SKELETON_ROWS = 6

// Skeleton rows carry the same full-bleed box and content inset as the real
// rows, so the wrapper adds no horizontal padding of its own.
export const SearchResultsSkeleton = ({ rowGutter }: { rowGutter?: number }) => (
  <View testID='search-results-skeleton'>
    <TracksListSkeleton rowGutter={rowGutter} rowCount={SKELETON_ROWS} />
  </View>
)
