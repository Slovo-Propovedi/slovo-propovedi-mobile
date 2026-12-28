import { StyleSheet } from 'react-native'
import Animated, { type SharedValue, useSharedValue } from 'react-native-reanimated'
import { type PlaylistData } from 'entities/playlist'
import { type AudioPlayerData } from 'entities/sermon'
import { COLORS, PLAYER_SUBTITLE_ALPHA, useTheme, withAlpha } from 'shared/ui/theme'
import { getPlayerSubtitle } from '../../lib/getPlayerSubtitle'
import { FULLSCREEN_TRACK_FONT_SIZE } from '../../lib/trackTextMetrics'
import { PlayerTrackText } from '../PlayerTrackText'
import { usePersistentTitleStyle } from './usePersistentTitleStyle'

/**
 * The single continuously mounted title + subtitle block of the player. It
 * rests exactly on the mini pill text slot, grows/moves as one flight layer to
 * the fullscreen TrackInfoRow text slot, then flies to the compact queue row
 * title slot while its glyphs shrink uniformly. Never remounts across
 * expand/collapse or the queue morph.
 * @param root0 - Title block props.
 * @param root0.accessible - Exposes the text to assistive tech (fullscreen owner).
 * @param root0.audio - Current sermon backing the title.
 * @param root0.isQueueSurface - Whether the queue surface owns the flight/clip window.
 * @param root0.morphProgress - Queue morph progress (0 = cover, 1 = list).
 * @param root0.playlist - Playlist supplying the subtitle fallback chain.
 * @param root0.progress - Expand/collapse progress (0 = mini pill, 1 = fullscreen).
 * @param root0.tabBarHeight - Measured height of the floating tab row.
 */
export const PersistentTitleBlock = ({
  accessible = true,
  audio,
  isQueueSurface = false,
  morphProgress,
  playlist,
  progress,
  tabBarHeight,
}: {
  accessible?: boolean
  audio: AudioPlayerData
  isQueueSurface?: boolean
  morphProgress?: SharedValue<number>
  playlist: null | PlaylistData
  progress: SharedValue<number>
  tabBarHeight: number
}) => {
  const { currentTheme } = useTheme()
  const zeroMorph = useSharedValue(0)
  const titleStyle = usePersistentTitleStyle({
    currentTheme,
    isQueueSurface,
    morphProgress: morphProgress ?? zeroMorph,
    progress,
    tabBarHeight,
  })
  const subtitle = getPlayerSubtitle(audio, playlist)
  const hidden = !accessible || titleStyle.isHidden
  const fullSubtitleColor = withAlpha(COLORS.white, PLAYER_SUBTITLE_ALPHA)

  return (
    <Animated.View
      pointerEvents='none'
      accessibilityElementsHidden={hidden}
      style={[styles.clipWindow, titleStyle.clipWindowStyle]}
      importantForAccessibility={hidden ? 'no-hide-descendants' : 'yes'}
    >
      <Animated.View style={[styles.layer, titleStyle.frame, titleStyle.outerStyle]}>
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
  clipWindow: {
    bottom: 0,
    left: 0,
    overflow: 'hidden',
    position: 'absolute',
    right: 0,
  },
  layer: {
    position: 'absolute',
  },
})
