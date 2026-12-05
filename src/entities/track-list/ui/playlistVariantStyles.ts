import { StyleSheet } from 'react-native'
import { FONT_SIZES, INDENTS, RADIUSES } from 'shared/ui/theme/themed'
import { withAlpha } from 'shared/ui/theme/withAlpha'

const SUBTITLE_ALPHA = 0.65
const COMPLETED_ALPHA = 0.6
// The default artwork radius is RADIUSES.low (8) and no RADIUSES token is
// smaller, so the tighter playlist corner derives from that token.
const ARTWORK_RADIUS = RADIUSES.low / 2

export const PLAYLIST_DOTS_ICON_SIZE = 26

export const createPlaylistVariantStyles = (textColor: string) =>
  StyleSheet.create({
    albumArt: {
      borderRadius: ARTWORK_RADIUS,
    },
    subtitle: {
      color: withAlpha(textColor, SUBTITLE_ALPHA),
      fontSize: FONT_SIZES.base,
      marginTop: INDENTS.lowest,
    },
    title: {
      color: textColor,
      fontSize: FONT_SIZES.lg,
      fontWeight: '400',
    },
    titleCompleted: {
      color: withAlpha(textColor, COMPLETED_ALPHA),
    },
    // Playing stays on the palette text color: the artwork badge, not the title
    // tint, carries the "now playing" cue on a colored background.
    titlePlaying: {
      color: textColor,
    },
  })
