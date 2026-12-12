import { StyleSheet } from 'react-native'
import { FONT_SIZES, INDENTS, MIN_TOUCH_TARGET, RADIUSES } from 'shared/ui/theme'
import { headerControlTop } from './expandedControlsStyles'
import { playerLateralGutter, playerLateralGutterEdge } from './playerLateralGutter'

// Enlarged (from 64) so the compact cover reads as a real square beside the
// two-line block; the fallback slot and the row layout share this one value.
export const PLAYLIST_COMPACT_COVER_SIZE = 80

// Queue rows carry a built-in horizontal margin (INDENTS.middle). Cancelling it
// keeps the row's own inner padding and lands its cover and trailing menu on the
// shared lateral gutter instead of one step inside it.
export const PLAYLIST_INLINE_ROW_GUTTER = -INDENTS.middle

// Air below the last row so it can scroll clear of the pinned transport block
// instead of resting under it.
const PLAYLIST_INLINE_BOTTOM_AIR = 80

// Pinned playlist header band: the row's touch target plus its bottom margin.
// The sticky cell pins at the clip edge, so queue auto-scrolls offset by this
// exact height to keep the target row clear of the opaque band.
const PLAYLIST_INLINE_STICKY_ROW_HEIGHT = MIN_TOUCH_TARGET
export const PLAYLIST_INLINE_STICKY_BAND_HEIGHT = PLAYLIST_INLINE_STICKY_ROW_HEIGHT + INDENTS.low

// Square slot of the compact cover inside the middle area. Shared by the row's
// layout and the morph's fallback geometry, so the shared artwork lands on the
// real slot even before the first measurement.
export const compactCoverSlot = (insets: { left: number; top: number }) => ({
  left: playerLateralGutterEdge(insets.left),
  size: PLAYLIST_COMPACT_COVER_SIZE,
  top: headerControlTop(insets.top) + MIN_TOUCH_TARGET + INDENTS.low,
})

export const playlistInlineStyles = StyleSheet.create({
  clipArea: {
    flex: 1,
    overflow: 'hidden',
  },
  compactArtwork: {
    borderRadius: RADIUSES.slider,
    height: PLAYLIST_COMPACT_COVER_SIZE,
    overflow: 'hidden',
    width: PLAYLIST_COMPACT_COVER_SIZE,
  },
  compactFavorites: {
    alignItems: 'center',
    flexDirection: 'row',
  },
  compactRow: {
    alignItems: 'center',
    flexDirection: 'row',
    marginBottom: INDENTS.medium,
  },
  compactTextContainer: {
    flex: 1,
    marginLeft: INDENTS.middle,
  },
  container: {
    flex: 1,
    overflow: 'hidden',
  },
  headerRow: {
    alignItems: 'center',
    flexDirection: 'row',
    height: PLAYLIST_INLINE_STICKY_ROW_HEIGHT,
    marginBottom: INDENTS.low,
  },
  headerTitle: {
    flex: 1,
    fontSize: FONT_SIZES.h2,
    fontWeight: 'bold',
  },
  list: {
    flex: 1,
  },
  listContent: {
    paddingBottom: PLAYLIST_INLINE_BOTTOM_AIR + INDENTS.medium,
  },
})

// Root of the inline queue: clears the top-corner chrome and applies the same
// lateral gutters the header, rows and progress block use. The compact row is
// the list's first scroll cell, so the whole queue rides one native offset.
export const playlistInlineRoot = (insets: { left: number; right: number; top: number }) => {
  const gutter = playerLateralGutter(insets)

  return [
    playlistInlineStyles.container,
    {
      // Clear the top-corner chrome (close/help/stop-all) so the clip edge below
      // this padding is the panel edge.
      paddingLeft: gutter.left,
      paddingRight: gutter.right,
      paddingTop: compactCoverSlot(insets).top,
    },
  ]
}

// The list frame starts at the clip edge and has no reserved top block: the
// first content cell is the compact cover row itself.
export const playlistInlineListContent = playlistInlineStyles.listContent
