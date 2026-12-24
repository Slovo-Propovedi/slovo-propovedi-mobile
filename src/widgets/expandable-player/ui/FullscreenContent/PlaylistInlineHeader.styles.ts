import { StyleSheet } from 'react-native'
import { FONT_SIZES, INDENTS } from 'shared/ui/theme'

// Two-line continuation header: bold title line + muted subtitle line + their
// gap. The low bottom pad completes the pinned band cell: the backdrop copy
// fills exactly this window, so rows hard-clip under it.
const HEADER_TITLE_LINE_HEIGHT = 30
const HEADER_SUBTITLE_LINE_HEIGHT = 22
const HEADER_LINE_GAP = INDENTS.lowest
const HEADER_CONTENT_HEIGHT =
  HEADER_TITLE_LINE_HEIGHT + HEADER_SUBTITLE_LINE_HEIGHT + HEADER_LINE_GAP
export const PLAYLIST_INLINE_STICKY_BAND_HEIGHT = HEADER_CONTENT_HEIGHT + INDENTS.low

export const playlistInlineHeaderStyles = StyleSheet.create({
  headerRow: {
    gap: HEADER_LINE_GAP,
    height: PLAYLIST_INLINE_STICKY_BAND_HEIGHT,
    paddingBottom: INDENTS.low,
  },
  headerSubtitle: {
    fontSize: FONT_SIZES.lg,
    lineHeight: HEADER_SUBTITLE_LINE_HEIGHT,
  },
  headerTitle: {
    fontSize: FONT_SIZES.h2,
    fontWeight: 'bold',
    lineHeight: HEADER_TITLE_LINE_HEIGHT,
  },
})
