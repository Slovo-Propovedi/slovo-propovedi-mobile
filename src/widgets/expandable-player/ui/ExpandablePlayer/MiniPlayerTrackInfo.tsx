import { type StyleProp, View, type ViewStyle } from 'react-native'
import { type PlaylistData } from 'entities/playlist'
import { type AudioPlayerData } from 'entities/sermon'
import { FONT_SIZES } from 'shared/ui/theme'
import { getPlayerSubtitle } from '../../lib/getPlayerSubtitle'
import { PlayerTrackText } from '../PlayerTrackText'
import { type createMiniStyles } from './miniStyles'

const MINI_ARTWORK_SLOT_TEST_ID = 'mini-artwork-slot'

/**
 * Artwork slot and the two-line marquee block of the mini pill. The slot
 * reserves the cover geometry but paints no image: the single persistent cover
 * layer owns the artwork across the mini → fullscreen flight. Shared by the
 * compact row and the wide layout so the track identity renders from one place.
 * @param root0 - Track info props.
 * @param root0.audio - Current sermon (title and reference source).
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
      <View style={miniStyles.miniCover} testID={MINI_ARTWORK_SLOT_TEST_ID} />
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
