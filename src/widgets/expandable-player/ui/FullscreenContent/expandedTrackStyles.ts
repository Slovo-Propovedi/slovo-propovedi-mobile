import { StyleSheet } from 'react-native'
import {
  COLORS,
  FONT_SIZES,
  INDENTS,
  PLAYER_SUBTITLE_ALPHA,
  RADIUSES,
  withAlpha,
} from 'shared/ui/theme'

// Horizontal inset so the pill never slides under the 48×48 close button
// (expandedControlsStyles.closeButton) or the always-on 48×48 help button that
// owns the right slot (expandedControlsStyles.helpButton). The applied lateral
// safe-area inset is added to this value at render time.
export const NEXT_SERMON_HORIZONTAL_SAFE_AREA = INDENTS.medium + 48 + INDENTS.medium

export const expandedTrackStyles = StyleSheet.create({
  artistName: {
    color: withAlpha(COLORS.white, PLAYER_SUBTITLE_ALPHA),
    fontSize: FONT_SIZES.lg,
    marginTop: INDENTS.low,
    textAlign: 'center',
  },

  nextSermonAnchor: {
    alignItems: 'center',
    left: 0,
    paddingHorizontal: NEXT_SERMON_HORIZONTAL_SAFE_AREA,
    // In StyleSheet.create (not inline): web RNW has no CSS value 'box-none', it only
    // polyfills box-none/box-only when compiling styles to classes (see web.md).
    pointerEvents: 'box-none',
    position: 'absolute',
    right: 0,
    zIndex: 1,
  },

  nextSermonChevron: {
    color: '#9ca3af',
    fontSize: FONT_SIZES.md,
  },

  nextSermonContainer: {
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.35)',
    borderColor: 'rgba(255,255,255,0.15)',
    borderRadius: RADIUSES.round,
    borderWidth: 1,
    maxWidth: '100%',
    paddingHorizontal: INDENTS.middle,
    paddingVertical: INDENTS.low,
  },

  nextSermonLabel: {
    color: '#9ca3af',
    fontSize: FONT_SIZES.md,
    textAlign: 'center',
  },

  nextSermonRow: {
    alignItems: 'center',
    columnGap: INDENTS.low,
    flexDirection: 'row',
  },

  nextSermonTitle: {
    color: '#fff',
    fontSize: FONT_SIZES.xl,
    fontWeight: '500',
    marginTop: INDENTS.lowest,
    textAlign: 'center',
  },

  nextSermonTitleWrapper: {
    overflow: 'hidden',
  },

  timeText: {
    color: '#9ca3af',
    fontSize: FONT_SIZES.sm,
    width: 50,
  },

  // The duration label closes the time row, so its ink must end at the row's
  // right edge to sit on the progress bar's end.
  timeTextEnd: {
    textAlign: 'right',
  },

  trackTitle: {
    color: '#fff',
    fontSize: FONT_SIZES.xxl,
    fontWeight: 'bold',
    textAlign: 'center',
  },
})
