import { StyleSheet, type ViewStyle } from 'react-native'
import { FONT_SIZES, INDENTS, RADIUSES } from 'shared/ui/theme'

export const TRACK_HEIGHT = 40
export const TRACK_PADDING = 3
// Definite numeric height for the pressable cell: stretch/percentage sizing
// does not reliably define the Android hit rect, an explicit size does.
const SEGMENT_HEIGHT = TRACK_HEIGHT - 2 * TRACK_PADDING
const ITEM_HEIGHT = 36
const PAGE_GUTTER = INDENTS.high
const ROW_GUTTER = INDENTS.lowest
const SMALL_GAP = INDENTS.low

export const createScopeInsetStyle = (
  horizontalInset: number,
  verticalInset?: number,
): ViewStyle => ({
  paddingHorizontal: horizontalInset,
  ...(verticalInset === undefined
    ? {}
    : { paddingBottom: verticalInset, paddingTop: verticalInset }),
})

export const styles = StyleSheet.create({
  label: { fontSize: FONT_SIZES.base },
  resultsItem: {
    alignItems: 'center',
    borderRadius: RADIUSES.round,
    height: ITEM_HEIGHT,
    justifyContent: 'center',
    paddingHorizontal: INDENTS.low,
  },
  resultsItemSelected: { paddingHorizontal: INDENTS.medium },
  resultsLabel: { fontSize: FONT_SIZES.md },
  resultsRow: {
    alignItems: 'center',
    gap: INDENTS.low,
    paddingHorizontal: PAGE_GUTTER,
    paddingVertical: ROW_GUTTER,
  },
  scopeRow: {
    overflow: 'visible',
    paddingBottom: SMALL_GAP,
    paddingHorizontal: PAGE_GUTTER,
    paddingTop: ROW_GUTTER,
  },
  scopeScroll: { flexGrow: 0 },
  scopeScrollContent: {
    paddingBottom: SMALL_GAP,
    paddingHorizontal: PAGE_GUTTER,
    paddingTop: ROW_GUTTER,
  },
  // No cross-stretch ambiguity: the glass track spans the full row width.
  scopeTrackWrapper: { width: '100%' },
  segment: {
    alignItems: 'center',
    borderRadius: RADIUSES.round,
    // The Pressable itself is the cell: numeric height + flex width make the
    // hit rect exactly the highlighted segment, padding-free. The background is
    // committed per state in PillTabSegment (scope: transparent until selected,
    // results: page background). Touch does not depend on a drawable — Pressable
    // keeps the cell as collapsable={false} (flat-row device smoke).
    height: SEGMENT_HEIGHT,
    justifyContent: 'center',
    paddingHorizontal: INDENTS.middle,
  },
  segmentStretch: { flex: 1, paddingHorizontal: 0 },
  track: {
    borderRadius: RADIUSES.round,
    flexDirection: 'row',
    height: TRACK_HEIGHT,
    overflow: 'visible',
    padding: TRACK_PADDING,
  },
  trackStretch: { flexGrow: 1, width: '100%' },
})
