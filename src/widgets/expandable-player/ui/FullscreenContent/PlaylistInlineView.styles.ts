import { StyleSheet } from 'react-native'
import { TRACK_LIST_ITEM_SIZES } from 'entities/track-list'
import {
  FONT_SIZES,
  INDENTS,
  MIN_TOUCH_TARGET,
  PLAYER_SUBTITLE_ALPHA,
  RADIUSES,
  withAlpha,
} from 'shared/ui/theme'
import { headerControlTop } from './expandedControlsStyles'
import { playerLateralGutter, playerLateralGutterEdge } from './playerLateralGutter'

const COMPACT_COVER_SIZE = 64

// Fixed metrics of the inline queue. The list is borderless: there is no
// divider block, so the row stride is the row height alone (album art plus the
// item container's vertical padding).
export const PLAYLIST_INLINE_ROW_STRIDE = TRACK_LIST_ITEM_SIZES.albumArtSize + INDENTS.middle * 2

// Queue rows carry a built-in horizontal margin (INDENTS.middle). Cancelling it
// keeps the row's own inner padding and lands its cover and trailing menu on the
// shared lateral gutter instead of one step inside it.
export const PLAYLIST_INLINE_ROW_GUTTER = -INDENTS.middle

// Alpha fade band above the list's bottom edge. Rows dissolve over roughly one
// row stride instead of ending on a solid scrim, so the non-uniform blurhash
// backdrop shows through the queue's tail.
export const PLAYLIST_INLINE_FADE_ZONE = 80

// White on the artwork-derived fullscreen backdrop (the player never follows the
// light theme here).
const PLAYER_TEXT = '#fff'

// Square slot of the compact cover inside the middle area. Shared by the row's
// layout and the morph's fallback geometry, so the shared artwork lands on the
// real slot even before the first measurement.
export const compactCoverSlot = (insets: { left: number; top: number }) => ({
  left: playerLateralGutterEdge(insets.left),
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
    color: withAlpha(PLAYER_TEXT, PLAYER_SUBTITLE_ALPHA),
    fontSize: FONT_SIZES.lg,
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
    // The header+list block carries a negative bottom margin so its list keeps
    // reaching the transport block while the block slides up; clip that overflow
    // instead of painting rows behind the pinned controls.
    overflow: 'hidden',
  },
  headerRow: {
    alignItems: 'center',
    flexDirection: 'row',
    marginBottom: INDENTS.low,
  },
  headerTitle: {
    color: PLAYER_TEXT,
    flex: 1,
    fontSize: FONT_SIZES.h2,
    fontWeight: 'bold',
  },
  list: {
    flex: 1,
  },
  listContent: {
    // Two fade zones plus a gutter of air: the last row can scroll clear of the
    // fade band and sit above the pinned transport block, not under it.
    paddingBottom: PLAYLIST_INLINE_FADE_ZONE * 2 + INDENTS.medium,
  },
  translatingBlock: {
    flex: 1,
  },
})

// Root of the inline queue: clears the top-corner chrome and applies the same
// lateral gutters the header, rows and progress block use. The compact row sits
// in flow at the top, so the morph placeholder keeps its resting position.
export const playlistInlineRoot = (insets: { left: number; right: number; top: number }) => {
  const gutter = playerLateralGutter(insets)

  return [
    playlistInlineStyles.container,
    {
      // Clear the top-corner chrome (close/help/stop-all) instead of sliding the
      // compact row under it.
      paddingLeft: gutter.left,
      paddingRight: gutter.right,
      paddingTop: compactCoverSlot(insets).top,
    },
  ]
}

// The list frame now starts below the fixed playlist header, so the content has
// no top reservation: the first row begins exactly at the frame top.
export const playlistInlineListContent = playlistInlineStyles.listContent
