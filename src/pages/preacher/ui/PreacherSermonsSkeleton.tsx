import { View } from 'react-native'
import { TracksListSkeleton } from 'entities/track-list'

const SKELETON_ROWS = 6

export const PreacherSermonsSkeleton = () => (
  <View>
    <TracksListSkeleton rowCount={SKELETON_ROWS} />
  </View>
)
