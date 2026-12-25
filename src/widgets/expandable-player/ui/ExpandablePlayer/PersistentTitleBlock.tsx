import { StyleSheet } from 'react-native'
import Animated, { type SharedValue } from 'react-native-reanimated'
import { type PlaylistData } from 'entities/playlist'
import { type AudioPlayerData } from 'entities/sermon'
import { COLORS, PLAYER_SUBTITLE_ALPHA, useTheme, withAlpha } from 'shared/ui/theme'
import { getPlayerSubtitle } from '../../lib/getPlayerSubtitle'
import { FULLSCREEN_TRACK_FONT_SIZE } from '../../lib/trackTextMetrics'
import { PlayerTrackText } from '../PlayerTrackText'
import { usePersistentTitleStyle } from './usePersistentTitleStyle'

/**
 * The single continuously mounted title + subtitle block of the player. It
 * rests exactly on the mini pill text slot and grows/moves as one flight layer
 * to the fullscreen TrackInfoRow text slot, arriving with identity transforms
 * at p = 1. Never remounts across expand/collapse.
 * @param root0 - Title block props.
 * @param root0.accessible - Exposes the text to assistive tech (fullscreen owner).
 * @param root0.audio - Current sermon backing the title.
 * @param root0.playlist - Playlist supplying the subtitle fallback chain.
 * @param root0.progress - Expand/collapse progress (0 = mini pill, 1 = fullscreen).
 */
export const PersistentTitleBlock = ({
  accessible = true,
  audio,
  playlist,
  progress,
}: {
  accessible?: boolean
  audio: AudioPlayerData
  playlist: null | PlaylistData
  progress: SharedValue<number>
}) => {
  const { currentTheme } = useTheme()
  const titleStyle = usePersistentTitleStyle({ currentTheme, progress })
  const subtitle = getPlayerSubtitle(audio, playlist)
  const hidden = !accessible || titleStyle.isHidden
  const fullSubtitleColor = withAlpha(COLORS.white, PLAYER_SUBTITLE_ALPHA)

  return (
    <Animated.View
      pointerEvents='none'
      accessibilityElementsHidden={hidden}
      style={[styles.layer, titleStyle.frame, titleStyle.outerStyle]}
      importantForAccessibility={hidden ? 'no-hide-descendants' : 'yes'}
    >
      <Animated.View style={[styles.clip, titleStyle.clipStyle]}>
        <PlayerTrackText
          subtitle={subtitle}
          title={audio.title || ''}
          titleColor={COLORS.white}
          subtitleColor={fullSubtitleColor}
          fontSize={FULLSCREEN_TRACK_FONT_SIZE}
          lineTransform={titleStyle.contentStyle}
          viewportWidth={titleStyle.viewportWidth}
          titleAnimatedStyle={titleStyle.titleColorStyle}
          subtitleAnimatedStyle={titleStyle.subtitleColorStyle}
        />
      </Animated.View>
    </Animated.View>
  )
}

const styles = StyleSheet.create({
  clip: {
    bottom: 0,
    left: 0,
    overflow: 'hidden',
    position: 'absolute',
    right: 0,
    top: 0,
    transformOrigin: 'left top',
  },
  layer: {
    position: 'absolute',
  },
})
