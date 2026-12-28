import { memo } from 'react'
import { useWindowDimensions, View } from 'react-native'
import { MIN_TOUCH_TARGET } from 'shared/ui/theme'
import { FULLSCREEN_TRACK_FONT_SIZE, getTrackTextHeight } from '../../lib/trackTextMetrics'
import { type createStyles } from '../ExpandablePlayer/styles'
import { FAVORITE_CLUSTER_WIDTH } from './favoriteButtonStyles'

/**
 * Bottom track row of the cover mode. The persistent title block owns the
 * fullscreen title/subtitle and `PersistentFavorites` owns the [♥][＋] cluster;
 * this row reserves their exact slots so the controls block keeps its
 * geometry.
 * @param root0 - Row props.
 * @param root0.styles - Fullscreen player styles.
 */
export const TrackInfoRow = memo(({ styles }: { styles: ReturnType<typeof createStyles> }) => {
  const { fontScale } = useWindowDimensions()

  return (
    <View style={styles.trackInfoRow}>
      <View
        testID='track-info-title-slot'
        style={[
          styles.trackInfoTextContainer,
          { height: getTrackTextHeight(FULLSCREEN_TRACK_FONT_SIZE, fontScale) },
        ]}
      />
      <View style={favoritesSlot} testID='track-info-favorites-slot' />
    </View>
  )
})

const favoritesSlot = {
  height: MIN_TOUCH_TARGET,
  width: FAVORITE_CLUSTER_WIDTH,
} as const
