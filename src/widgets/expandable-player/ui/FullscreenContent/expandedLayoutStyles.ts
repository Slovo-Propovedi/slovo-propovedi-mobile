import { StyleSheet } from 'react-native'
import { APP_MAX_CONTENT_WIDTH } from 'shared/ui/layout'
import { INDENTS, MIN_TOUCH_TARGET, RADIUSES } from 'shared/ui/theme'
import {
  FULLSCREEN_ARTWORK_MAX_WIDTH,
  FULLSCREEN_ARTWORK_WIDTH_RATIO,
} from '../../lib/fullscreenArtworkFit'
import { WIDE_FULLSCREEN_ARTWORK_MAX } from '../../lib/wideFullscreenPlayerLayout'

// Percentage string for the style; derived from the single ratio so the style,
// the morph fallback slots and the collapse threshold can never drift apart.
const FULLSCREEN_ARTWORK_WIDTH_PERCENT: `${number}%` = `${Math.round(
  FULLSCREEN_ARTWORK_WIDTH_RATIO * 100,
)}%`

export const expandedLayoutStyles = StyleSheet.create({
  backgroundContainer: {
    ...StyleSheet.absoluteFill,
  },

  bottomContentContainer: {
    paddingBottom: INDENTS.high * 2,
    paddingHorizontal: INDENTS.medium,
    // Vertical-only inverse compensation anchors to the bottom edge of the
    // current sheet box; the width stays bound to the sheet.
    transformOrigin: 'bottom center',
  },

  // Whole fullscreen controls column (progress block + transport + actions).
  // It fills the gutter box on narrow screens; the wide variant caps the same
  // column (inline dynamic maxWidth) so every row shares one column width.
  controlsColumn: {
    alignSelf: 'center',
    width: '100%',
  },

  fullContainer: {
    bottom: 0,
    flex: 1,
    left: 0,
    position: 'absolute',
    right: 0,
    top: 0,
  },

  // Artwork square in fullscreen, geometry mirrors the square slider cards
  // ("На неделю"): height == width, RADIUSES.slider corners, cover-fit.
  fullscreenArtwork: {
    aspectRatio: 1,
    borderRadius: RADIUSES.slider,
    maxWidth: FULLSCREEN_ARTWORK_MAX_WIDTH,
    overflow: 'hidden',
    width: FULLSCREEN_ARTWORK_WIDTH_PERCENT,
  },

  // Wide layout cap for the same square: matches `getFullscreenArtworkFit`'s
  // wide maximum so the invisible slot and the persistent cover agree.
  fullscreenArtworkWide: {
    maxWidth: WIDE_FULLSCREEN_ARTWORK_MAX,
  },

  // Flex-column space between header and controls; centers the square.
  fullscreenArtworkWrapper: {
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
  },

  // Absolute wrapper of the header group, so its staged collapse opacity
  // applies to every top-corner control at once. It must also out-rank the
  // later middle-area sibling: without a stacking context here, that sibling's
  // full-screen tap surface and edge seek zones covered the help button and
  // swallowed its presses (the zIndex on the controls stays scoped to this
  // group, so it could not lift them on its own).
  headerGroup: {
    ...StyleSheet.absoluteFill,
    zIndex: 300,
  },

  spacer: {
    flex: 1,
  },

  trackInfoRow: {
    alignItems: 'center',
    // Desktop-web: the title and the [♥][＋] favorite cluster stay in a centered
    // column; the progress bar and header below/above keep the full width.
    alignSelf: 'center',
    flexDirection: 'row',
    marginBottom: INDENTS.high,
    maxWidth: APP_MAX_CONTENT_WIDTH,
    width: '100%',
  },

  // The shared text block left-aligns each line itself, so the host must let
  // it take the full row width; a shrink-wrapped box would make overflowing
  // titles measure against a text-wide container.
  trackInfoTextContainer: {
    flex: 1,
  },

  // Wide actions cluster: pinned above the later-painted queue panel, while its
  // flow spacer keeps the column height. Its right inset comes from
  // `wideActionsClusterStyle`, lining the visible menu dots up with the wide
  // queue rows' dots on the same safe-area gutter.
  wideActionsCluster: {
    flexDirection: 'row',
    height: MIN_TOUCH_TARGET,
    position: 'absolute',
    zIndex: 300,
  },
  wideActionsSpacer: {
    height: MIN_TOUCH_TARGET,
  },
})
