import { View } from 'react-native'
import { TracksListItem } from 'entities/track-list'

const SKELETON_ROWS = 6

// The skeleton renders inside the list's padded content container, so it must
// not repeat `ROW_COVER_ALIGNMENT_PADDING`: double padding shifted the covers
// 20pt instead of the 16pt the field uses.
export const SearchResultsSkeleton = () => (
  <View testID='search-results-skeleton'>
    {Array.from({ length: SKELETON_ROWS }, (_, index) => (
      <TracksListItem.Skeleton key={index} />
    ))}
  </View>
)
