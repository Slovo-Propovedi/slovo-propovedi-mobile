import { StyleSheet } from 'react-native'
import {
  COLORS,
  FONT_SIZES,
  PLAYER_PROGRESS_ALPHA,
  type ThemeColors,
  withAlpha,
} from 'shared/ui/theme'

const PLAYED_FILL = withAlpha(COLORS.white, PLAYER_PROGRESS_ALPHA.played)
const BUFFERED_FILL = withAlpha(COLORS.white, PLAYER_PROGRESS_ALPHA.buffered)
const UNPLAYED_FILL = withAlpha(COLORS.white, PLAYER_PROGRESS_ALPHA.track)

export const createProgressBarStyles = (theme: ThemeColors) =>
  StyleSheet.create({
    container: { width: '100%' },
    downloadProgress: {
      backgroundColor: BUFFERED_FILL,
      bottom: 0,
      pointerEvents: 'none',
      position: 'absolute',
      top: 0,
    },
    progress: {
      ...StyleSheet.absoluteFill,
      backgroundColor: PLAYED_FILL,
      borderBottomLeftRadius: 2.5,
      borderTopLeftRadius: 2.5,
      pointerEvents: 'none',
    },
    timeContainer: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 },
    timeText: { color: theme.textMuted, fontSize: FONT_SIZES.sm },
    track: {
      backgroundColor: UNPLAYED_FILL,
      borderRadius: 2.5,
      height: 5,
      pointerEvents: 'none',
      position: 'relative',
    },
    trackContainer: { height: 20, justifyContent: 'center' },
  })
