import { type StyleProp, View, type ViewStyle } from 'react-native'
import { type PlaylistData } from 'entities/playlist'
import { type AudioPlayerData } from 'entities/sermon'
import { CoverImage } from 'shared/ui'
import { FONT_SIZES } from 'shared/ui/theme'
import { getPlayerSubtitle } from '../../lib/getPlayerSubtitle'
import { PlayerTrackText } from '../PlayerTrackText'
import { type createMiniStyles } from './miniStyles'

/**
 * Artwork and the two-line marquee block of the mini pill. Shared by the
 * compact row and the wide layout so the track identity renders from one place.
 * @param root0 - Track info props.
 * @param root0.audio - Current sermon (artwork, title and reference source).
 * @param root0.miniStyles - Pill styles built for the active theme.
 * @param root0.playlist - Playlist context for the subtitle fallback chain.
 * @param root0.style - Layout overrides of the hosting row (wide-layout seam).
 * @param root0.textColor - Themed text tint the pill styles were built for.
 */
export const MiniPlayerTrackInfo = ({
  audio,
  miniStyles,
  playlist,
  style,
  textColor,
}: {
  audio: AudioPlayerData
  miniStyles: ReturnType<typeof createMiniStyles>
  playlist: null | PlaylistData
  style?: StyleProp<ViewStyle>
  textColor: string
}) => {
  const subtitle = getPlayerSubtitle(audio, playlist)

  return (
    <View style={[miniStyles.miniTrackInfo, style]}>
      <CoverImage
        eager
        uri={audio.artwork}
        style={miniStyles.miniCover}
        blurhash={audio.cover?.blurhash}
        imageWidth={audio.cover?.imageWidth}
        imageHeight={audio.cover?.imageHeight}
      />
      <PlayerTrackText
        subtitle={subtitle}
        titleColor={textColor}
        fontSize={FONT_SIZES.lg}
        title={audio.title || ''}
        subtitleColor={textColor}
        style={miniStyles.miniTextContainer}
      />
    </View>
  )
}
