import { memo } from 'react'
import Animated, {
  type SharedValue,
  useAnimatedStyle,
  useReducedMotion,
} from 'react-native-reanimated'
import { type PlaylistData } from 'entities/playlist'
import { type AudioPlayerData } from 'entities/sermon'
import { type DpadFocusTarget } from 'shared/lib/tv'
import { COLORS, FONT_SIZES, PLAYER_SUBTITLE_ALPHA, withAlpha } from 'shared/ui/theme'
import { getTrackInfoExitPose } from '../../lib/getMorphPoses'
import { getPlayerSubtitle } from '../../lib/getPlayerSubtitle'
import { type createStyles } from '../ExpandablePlayer/styles'
import { PlayerTrackText } from '../PlayerTrackText'
import { useExpandFocusInert } from './expandStagingContext'
import { PlayerFavoriteButtons } from './PlayerFavoriteButtons'
import { useExpandSecondaryStyle, useExpandTitleStyle } from './useExpandStageStyles'

/**
 * Bottom track row of the cover mode. It rides the artwork's upward travel and
 * fades out while the cover collapses into the queue (the compact row's own
 * texts take over), so the title and favorites never teleport between trees.
 * The texts come from the shared `PlayerTrackText` block (both lines marquee
 * together with an edge fade); the animated exit styles wrap its host row, not
 * the inner texts. Memoized so the content's per-position-tick re-renders never
 * reach it.
 * @param root0 - Row props.
 * @param root0.audio - Current sermon backing the title and favorites.
 * @param root0.favoriteFocus - Native focus targets of the favorite cluster.
 * @param root0.onAddToPlaylist - Opens the add-to-playlist modal.
 * @param root0.playlist - Queue supplying the playlist-context subtitle.
 * @param root0.progress - Shared morph progress (0 = cover, 1 = list).
 * @param root0.styles - Fullscreen player styles.
 * @param root0.travelY - Vertical artwork travel driving the row's exit slide.
 */
export const TrackInfoRow = memo(
  ({
    audio,
    favoriteFocus,
    onAddToPlaylist,
    playlist,
    progress,
    styles,
    travelY,
  }: {
    audio: AudioPlayerData
    favoriteFocus?: { addToPlaylist?: DpadFocusTarget; favorite?: DpadFocusTarget }
    onAddToPlaylist?: (sermon: AudioPlayerData) => void
    playlist: PlaylistData
    progress: SharedValue<number>
    styles: ReturnType<typeof createStyles>
    travelY: SharedValue<number>
  }) => {
    const reducedMotion = useReducedMotion()
    const style = useAnimatedStyle(() => {
      const pose = getTrackInfoExitPose(progress.value, travelY.value, reducedMotion)

      return { opacity: pose.opacity, transform: [{ translateY: pose.translateY }] }
    })
    const titleStyle = useExpandTitleStyle()
    const secondaryStyle = useExpandSecondaryStyle()
    const inertProps = useExpandFocusInert()

    return (
      <Animated.View {...inertProps} style={[styles.trackInfoRow, style]}>
        <Animated.View style={[styles.trackInfoTextContainer, titleStyle]}>
          <PlayerTrackText
            fontSize={FONT_SIZES.xxl}
            title={audio.title || ''}
            titleColor={COLORS.white}
            subtitle={getPlayerSubtitle(audio, playlist)}
            subtitleColor={withAlpha(COLORS.white, PLAYER_SUBTITLE_ALPHA)}
          />
        </Animated.View>
        <Animated.View style={secondaryStyle}>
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
