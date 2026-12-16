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

// Pinned playlist band: the row's touch target plus its bottom margin. The
// backdrop copy fills exactly this window, so rows hard-clip under it.
const PLAYLIST_INLINE_STICKY_ROW_HEIGHT = MIN_TOUCH_TARGET
export const PLAYLIST_INLINE_STICKY_BAND_HEIGHT = PLAYLIST_INLINE_STICKY_ROW_HEIGHT + INDENTS.low

// Ramp of the band copy's alpha, ending exactly AT the pin offset: while the
// header is still in flow the copy is shifted by at most the ramp over a
// blurred backdrop, and no row can reach the band before the pin.
export const PLAYLIST_INLINE_BAND_RAMP = 12

// Content height of the compact cover block (the list's header cell), which is
// also the content Y at which the playlist header cell pins: the gate offset.
export const PLAYLIST_INLINE_COVER_BLOCK_HEIGHT = PLAYLIST_COMPACT_COVER_SIZE + INDENTS.medium

// Square slot of the compact cover in the middle area. Shared by the row layout
// and the morph's fallback geometry, so the artwork lands before measurement.
export const compactCoverSlot = (insets: { left: number; top: number }) => ({
  left: playerLateralGutterEdge(insets.left),
  size: PLAYLIST_COMPACT_COVER_SIZE,
  top: headerControlTop(insets.top) + MIN_TOUCH_TARGET + INDENTS.low,
})

// Window offset of the queue viewport origin: the root padding clears the
// top-corner chrome and applies the lateral gutter. The band's backdrop copy is
// shifted by it so, when the cell pins, its frame lands on the real backdrop.
export const playlistInlineViewportOffset = (insets: {
  left: number
  right: number
  top: number
}) => {
  const gutter = playerLateralGutter(insets)

  return { left: gutter.left, top: compactCoverSlot(insets).top }
}

export const playlistInlineStyles = StyleSheet.create({
  bandCopy: {
    position: 'absolute',
  },
  // The oversized backdrop copy of the pinned band: exactly the band window, so
  // only the copy's 56 dp slice shows (the full-window frame is clipped here).
  bandMask: {
    ...StyleSheet.absoluteFill,
    overflow: 'hidden',
  },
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
  listContainer: {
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
  const viewport = playlistInlineViewportOffset(insets)

  return [
    playlistInlineStyles.container,
    {
      // Clear the top-corner chrome (close/help/stop-all) so the clip edge below
      // this padding is the panel edge.
      paddingLeft: viewport.left,
      paddingRight: playerLateralGutter(insets).right,
      paddingTop: viewport.top,
    },
  ]
}

// The list frame starts at the clip edge and has no reserved top block: the
// first content cell is the compact cover row itself.
export const playlistInlineListContent = playlistInlineStyles.listContent
