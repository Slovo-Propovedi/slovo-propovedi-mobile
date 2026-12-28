import { StyleSheet } from 'react-native'
import { type ThemeColors } from 'shared/ui/theme'

export const createCommonStyles = (theme: ThemeColors) =>
  StyleSheet.create({
    backdrop: {
      backgroundColor: theme.surface,
      left: 0,
      position: 'absolute',
      right: 0,
      top: 0,
      zIndex: 150,
    },
    // Resting glass representation: static committed layout, moved on a
    // compositor transform during the bar morph / expand flight (origin top left).
    blurGlassLayer: {
      overflow: 'hidden',
      position: 'absolute',
      transformOrigin: 'top left',
    },
    container: {
      overflow: 'hidden',
      position: 'absolute',
      // Static origin for the incoming transform-model flight (M3): the
      // container is laid out at fullscreen size and transform-mapped to the
      // pill. A pure keyboard-lift translateY is origin-independent, so today's
      // visuals are unchanged.
      transformOrigin: 'top left',
      zIndex: 200,
    },
    // Flight SVG representation: fullscreen box on the transform fast path.
    flightGlassLayer: {
      left: 0,
      overflow: 'hidden',
      position: 'absolute',
      top: 0,
    },
    flightGlassRim: {
      borderWidth: 1,
    },
    // Fullscreen slot for the two glass representations; sits below the mini
    // content layer and the container's cover/content root, above the page
    // backdrop. The slot itself carries no geometry animation.
    glassLayer: {
      ...StyleSheet.absoluteFill,
      zIndex: 160,
    },
    // Full-screen wrapper for the whole widget (background-recovery remount subtree).
    // pointerEvents must live inside StyleSheet.create (NOT inline): on web RNW only
    // polyfills the non-CSS values 'box-none'/'box-only' when it compiles a style to
    // classes; inline style.pointerEvents:'box-none' would emit the invalid CSS value
    // `pointer-events: box-none`, the browser drops it, the wrapper becomes
    // pointer-events:auto and swallows every touch on the page below the player.
    // Draw order: the widget is composed into the Tabs tabBar element right after
    // the bar, so on web both share ONE stacking context (every RN View is one; a
    // layout-level zIndex could never beat the bar nested in the navigator
    // wrapper). zIndex 20 keeps the normal/root states above the bar (10); the
    // tucked state (9) drops below it, so the pill slides under the search field.
    // Native flattening draws the same order. Elevation cannot carry this order:
    // Android reorders elevation only within sibling groups (opaque-red probe,
    // 2026-11-10).
    recoveryOverlay: {
      ...StyleSheet.absoluteFill,
      pointerEvents: 'box-none',
      zIndex: 20,
    },
    // Below the tab bar's floating container (zIndex 10): while the mini pill
    // tucks under the islands it must never paint over the search pill or ✕.
    recoveryOverlayTucked: {
      zIndex: 9,
    },
  })

// Full-screen pass-through layer that carries the keyboard lift of the mini pill.
// The pill's absolute geometry keeps resolving against the same full tab-layout box;
// the transform only shifts the rendered layer.
// `box-none` must be a PROP on the Animated.View, never a style key: Reanimated
// applies animated styles inline on web, and the browser drops the invalid CSS
// value `pointer-events: box-none`, leaving the overlay pointer-events:auto and
// swallowing every touch on the page (Issue: web UI unresponsive).
//
// `elevation` is intentionally absent: the islands row carries the elevation, so
// the draw order is the document one — screens -> tab bar (islands) -> player
// (pill). An elevation here only raced the tab-bar container's old projection
// and is no longer needed.
export const miniLayerStyle = StyleSheet.create({
  layer: {
    alignItems: 'center',
    bottom: 0,
    left: 0,
    // Pill content paints above the container's glass substrate and below the
    // container root (cover + fullscreen content, zIndex 200).
    position: 'absolute',
    right: 0,
    top: 0,
    zIndex: 180,
  },
}).layer

// Full-width column of the mini pill's absolute host. The pill itself is
// positioned INSIDE this column (its style carries column-relative `right`), so
// native flex re-centres the pill in the same Yoga pass as the island row on a
// rotation — no JS-computed live-window left can lag behind the relayout.
export const miniPillColumnStyle = StyleSheet.create({
  column: {
    height: '100%',
    position: 'relative',
    width: '100%',
  },
}).column
