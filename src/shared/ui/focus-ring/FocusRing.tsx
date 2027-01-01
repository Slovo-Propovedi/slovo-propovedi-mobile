import { StyleSheet, View } from 'react-native'
import { isBrandColor } from '../../brand'
import { useIsKeyboardFocus } from '../../lib/focus-visibility/useIsKeyboardFocus'
import { COLORS } from '../theme/colors'
import { useTheme } from '../theme/ThemeContext/useTheme'
import { useFocusRingInset, useFocusRingSurface } from './focusRingSurfaceContext'

const FOCUS_RING_WIDTH = 2

export const FOCUS_RING_TEST_ID = 'focus-ring'

export type FocusRingVariant = 'accent' | 'contrast'

// Focus ring drawn as an overlay on top of the focused element, INSIDE its
// bounds.
//
// An outline (or a border on the host) is painted UNDER the element's own
// descendants, so artwork or glyphs cover every straight edge and only the
// corner arcs survive. This View is the focused element's LAST child with a
// higher `zIndex`, so nothing the element renders can paint over the ring.
//
// The ring stays inside the element's layout box (0 insets). Drawing it outside
// with negative insets is clipped by native Android ancestor views (overflow
// clipping is the platform default on RN Android), which hid the ring entirely
// on TV. Shape is preserved by the caller-resolved radius (getFocusRingRadius),
// and z-order (last child, zIndex 1) keeps the border above the element content.
// Ring visibility is gated centrally by the input modality: TV (always),
// web/keyboard after Tab or a navigation key, touch platforms only after a
// hardware keyboard key and until the next touch press. Every ring consumer
// inherits the gate here.
// `radius` is the element's effective corner radius (square, pill or circle).
// An explicit `frame` draws around measured bounds instead of filling the parent.
// `variant`: `accent` (default) paints the brand accent; `contrast` is for hosts
// filled entirely with the accent (primary buttons), where an accent ring would
// blend in — it uses the theme foreground instead (white in dark, black in
// light), deliberately not `onPrimary`, whose light/dark direction is inverted.
export const FocusRing = ({
  frame,
  radius,
  testID = FOCUS_RING_TEST_ID,
  variant = 'accent',
}: {
  frame?: { height: number; left: number; top: number; width: number }
  radius: number
  testID?: string
  variant?: FocusRingVariant
}) => {
  const { currentTheme } = useTheme()
  const surface = useFocusRingSurface()
  const inset = useFocusRingInset()
  const isKeyboardFocus = useIsKeyboardFocus()
  if (!isKeyboardFocus) return null
  const boundsStyle =
    frame === undefined
      ? { bottom: inset, left: inset, right: inset, top: inset }
      : { height: frame.height, left: frame.left, top: frame.top, width: frame.width }
  const borderColor =
    variant === 'contrast'
      ? currentTheme.text
      : surface !== undefined && isBrandColor(surface)
        ? COLORS.white
        : currentTheme.primary

  return (
    <View
      testID={testID}
      pointerEvents='none'
      style={[styles.ring, boundsStyle, { borderColor, borderRadius: radius }]}
    />
  )
}

const styles = StyleSheet.create({
  ring: {
    borderWidth: FOCUS_RING_WIDTH,
    position: 'absolute',
    zIndex: 1,
  },
})
