import { Platform, StyleSheet } from 'react-native'
import { FONT_SIZES, INDENTS, RADIUSES } from 'shared/ui/theme/themed'
import { type ThemeColors } from 'shared/ui/theme/types'
import { withAlpha } from 'shared/ui/theme/withAlpha'
import { webNoFocusOutlineStyle } from 'shared/ui/webFocusOutline'

const ALBUM_ART_SIZE = 50
// The text column follows the row margin, padding, cover and its gap: 12+12+50+12 = 86.
export const ROW_HORIZONTAL_MARGIN = INDENTS.middle
const ROW_HORIZONTAL_PADDING = INDENTS.middle
const ALBUM_ART_GAP = INDENTS.middle
const ROW_ACTIVE_ALPHA = 0.12
const ROW_FOCUSED_ALPHA = 0.12

/**
 * Left offset of a row's text column on the given horizontal gutter.
 * @param rowGutter - Horizontal row margin (gutter) in dp.
 */
export const getTextColumnLeftOffset = (rowGutter: number) =>
  rowGutter + ROW_HORIZONTAL_PADDING + ALBUM_ART_SIZE + ALBUM_ART_GAP

export const TRACK_LIST_ITEM_SIZES = {
  albumArtSize: ALBUM_ART_SIZE,
  textColumnLeftOffset: getTextColumnLeftOffset(ROW_HORIZONTAL_MARGIN),
} as const

// Gated rows keep our focus tint on web; ungated rows keep the UA ring.
export const createTracksListStyles = (theme: ThemeColors, isFocusGated = false) =>
  StyleSheet.create({
    albumArt: {
      borderRadius: RADIUSES.low,
      height: TRACK_LIST_ITEM_SIZES.albumArtSize,
      width: TRACK_LIST_ITEM_SIZES.albumArtSize,
    },
    albumArtCompleted: {
      opacity: 0.5,
    },
    albumArtContainer: {
      marginRight: INDENTS.middle,
      position: 'relative',
    },
    albumArtPlaying: {
      opacity: 0.6,
    },
    cacheIconContainer: {
      alignItems: 'center',
      backgroundColor: 'rgba(0, 0, 0, 0.6)',
      borderRadius: 12,
      bottom: 4,
      height: 24,
      justifyContent: 'center',
      position: 'absolute',
      right: 4,
      width: 24,
    },
    container: {
      backgroundColor: theme.background,
      flex: 1,
    },
    divider: {
      backgroundColor: theme.surface,
      height: 1,
      marginLeft: TRACK_LIST_ITEM_SIZES.textColumnLeftOffset,
      marginRight: 0, // Flush right: the list content has no horizontal padding.
      marginVertical: INDENTS.low,
    },
    dotsButton: {
      padding: INDENTS.low,
    },
    itemContainer: {
      alignItems: 'center',
      flexDirection: 'row',
      // Transparent row: the only fill is the menu-open state below.
      marginHorizontal: INDENTS.middle,
      paddingHorizontal: INDENTS.middle,
      paddingVertical: INDENTS.middle,
      ...(isFocusGated && Platform.OS === 'web' ? webNoFocusOutlineStyle : {}),
    },
    itemContainerActive: {
      backgroundColor: withAlpha(theme.text, ROW_ACTIVE_ALPHA),
      zIndex: 100,
    },
    itemContainerFocused: {
      backgroundColor: withAlpha(theme.primary, ROW_FOCUSED_ALPHA),
    },
    playOrSoundBarsIconContainer: {
      alignItems: 'center',
      backgroundColor: theme.primary,
      borderRadius: 12,
      bottom: 4,
      height: 24,
      justifyContent: 'center',
      position: 'absolute',
      right: 4,
      width: 24,
    },
    progressBarBackground: {
      borderRadius: 1.5,
      bottom: 0,
      height: 3,
      left: 0,
      overflow: 'hidden',
      position: 'absolute',
      right: 0,
    },
    progressBarFill: {
      backgroundColor: theme.primary,
      height: '100%',
    },
    subtitle: {
      color: theme.textMuted,
      fontSize: FONT_SIZES.base,
      marginTop: INDENTS.lowest,
    },
    textContainer: {
      flex: 1,
      justifyContent: 'center',
    },
    title: {
      color: theme.text,
      fontSize: FONT_SIZES.md,
      fontWeight: '600',
    },
    titleCompleted: {
      color: theme.textMuted,
    },
    titlePlaying: {
      color: theme.primary,
    },
  })
