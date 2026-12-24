import { StyleSheet } from 'react-native'
import { getListRowContentInset } from 'shared/ui'
import { FONT_SIZES, INDENTS, RADIUSES } from 'shared/ui/theme/themed'
import { type ThemeColors } from 'shared/ui/theme/types'

const ALBUM_ART_SIZE = 50
// Default gutter of the full-bleed row: the row box touches the screen edges and
// only the content is inset by gutter + row padding (12 + 12 = 24, text at 86).
export const DEFAULT_ROW_GUTTER = INDENTS.middle
const ALBUM_ART_GAP = INDENTS.middle

/**
 * Left offset of a row's text column on the given horizontal gutter.
 * @param rowGutter - Horizontal row gutter in dp.
 */
export const getTextColumnLeftOffset = (rowGutter: number) =>
  getListRowContentInset(rowGutter) + ALBUM_ART_SIZE + ALBUM_ART_GAP

export const TRACK_LIST_ITEM_SIZES = {
  albumArtSize: ALBUM_ART_SIZE,
  textColumnLeftOffset: getTextColumnLeftOffset(DEFAULT_ROW_GUTTER),
} as const

export const createTracksListStyles = (theme: ThemeColors) =>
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
