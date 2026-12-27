import { memo } from 'react'
import { useWindowDimensions, View } from 'react-native'
import Animated, {
  type SharedValue,
  useAnimatedStyle,
  useReducedMotion,
} from 'react-native-reanimated'
import { type AudioPlayerData } from 'entities/sermon'
import { type DpadFocusTarget } from 'shared/lib/tv'
import { getTrackInfoExitPose } from '../../lib/getMorphPoses'
import { FULLSCREEN_TRACK_FONT_SIZE, getTrackTextHeight } from '../../lib/trackTextMetrics'
import { type createStyles } from '../ExpandablePlayer/styles'
import { useExpandFocusInert } from './expandStagingContext'
import { PlayerFavoriteButtons } from './PlayerFavoriteButtons'
import { useFavoritesRevealStyle } from './useFavoritesRevealStyle'

/**
 * Bottom track row of the cover mode. The persistent title block owns the
 * fullscreen title/subtitle; this row reserves the exact text slot and keeps
 * the favorites cluster (sliding out from behind the title block, revealed as
 * it clears the block's rect). It rides the artwork's upward travel and fades
 * out while the cover collapses into the queue. Memoized so the content's
 * per-position-tick re-renders never reach it.
 * @param root0 - Row props.
 * @param root0.audio - Current sermon backing the favorites.
 * @param root0.favoriteFocus - Native focus targets of the favorite cluster.
 * @param root0.onAddToPlaylist - Opens the add-to-playlist modal.
 * @param root0.progress - Shared morph progress (0 = cover, 1 = list).
 * @param root0.styles - Fullscreen player styles.
 * @param root0.travelY - Vertical artwork travel driving the row's exit slide.
 */
export const TrackInfoRow = memo(
  ({
    audio,
    favoriteFocus,
    onAddToPlaylist,
    progress,
    styles,
    travelY,
  }: {
    audio: AudioPlayerData
    favoriteFocus?: { addToPlaylist?: DpadFocusTarget; favorite?: DpadFocusTarget }
    onAddToPlaylist?: (sermon: AudioPlayerData) => void
    progress: SharedValue<number>
    styles: ReturnType<typeof createStyles>
    travelY: SharedValue<number>
  }) => {
    const reducedMotion = useReducedMotion()
    const { fontScale } = useWindowDimensions()
    const style = useAnimatedStyle(() => {
      const pose = getTrackInfoExitPose(progress.value, travelY.value, reducedMotion)

      return { opacity: pose.opacity, transform: [{ translateY: pose.translateY }] }
    })
    const favoritesStyle = useFavoritesRevealStyle()
    const inertProps = useExpandFocusInert()

    return (
      <Animated.View {...inertProps} style={[styles.trackInfoRow, style]}>
        <View
          testID='track-info-title-slot'
          style={[
            styles.trackInfoTextContainer,
            { height: getTrackTextHeight(FULLSCREEN_TRACK_FONT_SIZE, fontScale) },
          ]}
        />
        <Animated.View style={favoritesStyle}>
          <PlayerFavoriteButtons
            audio={audio}
            styles={styles}
            focus={favoriteFocus}
            onAddToPlaylist={onAddToPlaylist}
          />
        </Animated.View>
      </Animated.View>
    )
  },
)
