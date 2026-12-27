import { StyleSheet } from 'react-native'
import { APP_MAX_CONTENT_WIDTH } from 'shared/ui/layout'
import { INDENTS, RADIUSES } from 'shared/ui/theme'

// Desktop-web cap for the fullscreen artwork square.
const FULLSCREEN_ARTWORK_MAX_WIDTH = 480

// Side ratio of the artwork square within the fullscreen content width. Smaller
// than the old 80% so the cover reads as one element inside the player rather
// than filling the whole middle area (user smoke feedback: tune on device).
const FULLSCREEN_ARTWORK_WIDTH_RATIO = 0.62

// Percentage string for the style; derived from the single ratio so the style,
// the morph fallback slots and the collapse threshold can never drift apart.
const FULLSCREEN_ARTWORK_WIDTH_PERCENT: `${number}%` = `${Math.round(
  FULLSCREEN_ARTWORK_WIDTH_RATIO * 100,
)}%`

/**
 * Side of the centered fullscreen artwork square for a content width: the
 * shared ratio capped at the desktop width. The available middle-area height
 * caps it too, so a short landscape window (where `0.62·width` would spill
 * over the title and controls) keeps the square inside its slot instead of
 * overflowing the middle area. The static style keeps the same pair as a
 * percentage and a max-width; the pixel-sized derivations (persistent cover,
 * morph fallback slots, collapse threshold) go through this helper.
 * @param width - Content width available to the square.
 * @param maxHeight - Middle-area height the square must fit into; defaults to the desktop cap.
 */
export const getFullscreenArtworkSize = (
  width: number,
  maxHeight: number = FULLSCREEN_ARTWORK_MAX_WIDTH,
) => {
  'worklet'

  return Math.min(width * FULLSCREEN_ARTWORK_WIDTH_RATIO, FULLSCREEN_ARTWORK_MAX_WIDTH, maxHeight)
}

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
})
