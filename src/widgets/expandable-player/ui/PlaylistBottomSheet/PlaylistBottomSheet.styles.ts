import { StyleSheet } from 'react-native'
import { TRACK_LIST_ITEM_SIZES } from 'entities/track-list'
import { FONT_SIZES, INDENTS, type ThemeColors } from 'shared/ui/theme'

const DIVIDER_HEIGHT = 1

// Fixed layout metrics for the sheet list. A row is the album art plus the
// item container's vertical padding; the divider renders between rows and adds
// its own height plus both vertical margins to the stride. The horizontal row
// gutter does not affect the vertical stride.
const PLAYLIST_SHEET_ROW_HEIGHT = TRACK_LIST_ITEM_SIZES.albumArtSize + INDENTS.middle * 2
export const PLAYLIST_SHEET_ROW_STRIDE =
  PLAYLIST_SHEET_ROW_HEIGHT + DIVIDER_HEIGHT + INDENTS.low * 2

export const createStyles = (themeColors: ThemeColors) =>
  StyleSheet.create({
    background: { backgroundColor: themeColors.background },
    divider: {
      backgroundColor: themeColors.surface,
      height: DIVIDER_HEIGHT,
      marginLeft: TRACK_LIST_ITEM_SIZES.textColumnLeftOffset,
      // Flush right: the list content has no horizontal padding.
      marginRight: 0,
      marginVertical: INDENTS.low,
    },
    headerRow: {
      alignItems: 'center',
      flexDirection: 'row',
      paddingBottom: INDENTS.medium,
      paddingLeft: INDENTS.medium,
      paddingRight: INDENTS.low,
    },
    hiddenContent: { opacity: 0 },
    indicator: { backgroundColor: themeColors.textMuted },
    listContent: {
      borderTopColor: themeColors.surface,
      borderTopWidth: StyleSheet.hairlineWidth,
      paddingBottom: INDENTS.medium,
    },
    listWrapper: { flex: 1 },
    skeletonOverlay: {
      ...StyleSheet.absoluteFill,
      backgroundColor: themeColors.background,
    },
    title: {
      color: themeColors.text,
      flex: 1,
      fontSize: FONT_SIZES.h2,
      fontWeight: 'bold',
    },
  })
