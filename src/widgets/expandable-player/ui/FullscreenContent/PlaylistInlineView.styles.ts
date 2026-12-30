import { type StyleProp, StyleSheet, type ViewStyle } from 'react-native'
import { INDENTS, MIN_TOUCH_TARGET, RADIUSES } from 'shared/ui/theme'
import { getWideQueueListBottomPadding } from '../../lib/wideQueueFade'
import { headerControlTop } from './expandedControlsStyles'
import { playerLateralGutter } from './playerLateralGutter'

// Enlarged (from 64) so the compact cover reads as a real square beside the
// two-line block; the fallback slot and the row layout share this one value.
export const PLAYLIST_COMPACT_COVER_SIZE = 80

// Queue rows span the scroll viewport: zero inner padding plus `rowGutter={0}`
// keeps the cover on the gutter without a per-side overflow margin.
export const playlistInlineRowStyle = { paddingHorizontal: 0 }

// Horizontal inset of the focus ring frame from the scroll viewport edges.
export const PLAYLIST_INLINE_FOCUS_RING_INSET = INDENTS.lowest

// Air below the last row so it can scroll clear of the pinned transport block
// instead of resting under it.
const PLAYLIST_INLINE_BOTTOM_AIR = 80

// Content height of the compact cover block (the list's header cell), which is
// also the content Y at which the playlist header cell pins: the gate offset.
export const PLAYLIST_INLINE_COVER_BLOCK_HEIGHT = PLAYLIST_COMPACT_COVER_SIZE + INDENTS.medium

// Window offset of the queue viewport origin: the root padding clears the
// top-corner chrome and applies the lateral gutter; the band copy is shifted by it.
// The wide panel sits in its own column, so it uses the wider panel gutter.
export const playlistInlineViewportOffset = (
  insets: {
    left: number
    right: number
    top: number
  },
  isWide = false,
) => {
  const left = isWide ? INDENTS.high + insets.left : playerLateralGutter(insets).left

  return {
    left,
    top: headerControlTop(insets.top) + MIN_TOUCH_TARGET + INDENTS.low,
  }
}

export const playlistInlineStyles = StyleSheet.create({
  bandCopy: {
    position: 'absolute',
  },
  // The oversized backdrop copy of the pinned band, clipped to the band window.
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
  listContainer: {
    flex: 1,
  },
  listContent: {
    paddingBottom: PLAYLIST_INLINE_BOTTOM_AIR + INDENTS.medium,
  },
  panelFade: {
    flex: 1,
  },
})

// Root of the inline queue: clears the top-corner chrome and applies the same
// lateral gutters the header, rows and progress block use. The compact row is
// the list's first scroll cell, so the whole queue rides one native offset.
export const playlistInlineRoot = (
  insets: { left: number; right: number; top: number },
  isWide = false,
) => {
  const viewport = playlistInlineViewportOffset(insets, isWide)

  return [
    playlistInlineStyles.container,
    {
      // Clear the top-corner chrome (close/help/stop-all) so the clip edge below
      // this padding is the panel edge.
      paddingLeft: viewport.left,
      paddingRight: isWide ? INDENTS.high + insets.right : playerLateralGutter(insets).right,
      paddingTop: viewport.top,
    },
  ]
}

// The list frame starts at the clip edge and has no reserved top block: the
// first content cell is the compact cover row itself.
export const playlistInlineListContent = playlistInlineStyles.listContent

// Wide list content: extra bottom air so the last row scrolls fully above the
// vertical fade band; narrow keeps the shared list content untouched.
export const playlistInlineListContentStyle = (
  isWide: boolean,
  bottomPadding: number,
): StyleProp<ViewStyle> =>
  isWide
    ? [
        playlistInlineStyles.listContent,
        { paddingBottom: getWideQueueListBottomPadding(bottomPadding) },
      ]
    : playlistInlineStyles.listContent
