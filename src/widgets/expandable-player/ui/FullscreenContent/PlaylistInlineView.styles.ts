import { StyleSheet } from 'react-native'
import { TRACK_LIST_ITEM_SIZES } from 'entities/track-list'
import { FONT_SIZES, INDENTS, MIN_TOUCH_TARGET, RADIUSES } from 'shared/ui/theme'
import { headerControlTop } from './expandedControlsStyles'

const COMPACT_COVER_SIZE = 64

// Fixed metrics of the inline queue. The list is borderless: there is no
// divider block, so the row stride is the row height alone (album art plus the
// item container's vertical padding).
export const PLAYLIST_INLINE_ROW_STRIDE = TRACK_LIST_ITEM_SIZES.albumArtSize + INDENTS.middle * 2

// White on the artwork-derived fullscreen backdrop (the player never follows the
// light theme here).
const PLAYER_TEXT = '#fff'
const PLAYER_MUTED_TEXT = '#9ca3af'

// Square slot of the compact cover inside the middle area. Shared by the row's
// layout and the morph's fallback geometry, so the shared artwork lands on the
// real slot even before the first measurement.
export const compactCoverSlot = (insets: { left: number; top: number }) => ({
  left: INDENTS.medium + insets.left,
  size: COMPACT_COVER_SIZE,
  top: headerControlTop(insets.top) + MIN_TOUCH_TARGET + INDENTS.low,
})

export const playlistInlineStyles = StyleSheet.create({
  compactArtwork: {
    borderRadius: RADIUSES.slider,
    height: COMPACT_COVER_SIZE,
    overflow: 'hidden',
    width: COMPACT_COVER_SIZE,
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
  compactSubtitle: {
    color: PLAYER_MUTED_TEXT,
    fontSize: FONT_SIZES.sm,
    marginTop: INDENTS.lowest,
  },
  compactTextContainer: {
    flex: 1,
    marginLeft: INDENTS.middle,
  },
  compactTitle: {
    color: PLAYER_TEXT,
    fontSize: FONT_SIZES.lg,
    fontWeight: 'bold',
  },
  container: {
    flex: 1,
  },
  headerRow: {
    alignItems: 'center',
    flexDirection: 'row',
    marginBottom: INDENTS.low,
    paddingRight: INDENTS.low,
  },
  headerTitle: {
    color: PLAYER_TEXT,
    flex: 1,
    fontSize: FONT_SIZES.h2,
    fontWeight: 'bold',
  },
  listContent: {
    paddingBottom: INDENTS.medium,
  },
})

// Absolute overlay of the compact row, the playlist header and the mode row.
// The queue list keeps the full height beneath it and reserves this block's
// measured height as its content top padding, so rows scroll under the block.
export const playlistInlineHeaderBlock = (insets: {
  left: number
  right: number
  top: number
}) => ({
  left: 0,
  paddingLeft: INDENTS.medium + insets.left,
  paddingRight: INDENTS.medium + insets.right,
  // Clear the top-corner chrome (close/help/stop-all) instead of sliding the
  // compact row under it.
  paddingTop: compactCoverSlot(insets).top,
  position: 'absolute' as const,
  right: 0,
  top: 0,
})

// Content padding of the queue list: the block's measured height on top plus
// the same lateral gutters the block uses.
export const playlistInlineListContent = (
  insets: { left: number; right: number },
  headerBlockHeight: number,
) => [
  playlistInlineStyles.listContent,
  {
    paddingLeft: INDENTS.medium + insets.left,
    paddingRight: INDENTS.medium + insets.right,
    paddingTop: headerBlockHeight,
  },
]
