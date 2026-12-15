import { StyleSheet, View } from 'react-native'
import { useTheme } from '../theme/ThemeContext/useTheme'

const FOCUS_RING_WIDTH = 2

export const FOCUS_RING_TEST_ID = 'focus-ring'

// Focus ring drawn as an overlay AROUND the focused element.
//
// An outline (or a border on the host) is painted UNDER the element's own
// descendants, so artwork or glyphs cover every straight edge and only the
// corner arcs survive. This View is the focused element's LAST child with a
// higher `zIndex`, and its border sits OUTSIDE the element's bounds (negative
// insets), so neither its content nor a clipping glass host can hide the ring.
// Platform gating stays with the caller: web offsets the ring in CSS, iOS keeps
// the system's own focus visuals.
// `radius` is the element's effective corner radius (square, pill or circle).
// An explicit `frame` is the exact ring box: measured bounds are already
// outside the content and are never padded again.
export const FocusRing = ({
  frame,
  radius,
  testID = FOCUS_RING_TEST_ID,
}: {
  frame?: { height: number; left: number; top: number; width: number }
  radius: number
  testID?: string
}) => {
  const { currentTheme } = useTheme()
  const boundsStyle =
    frame === undefined
      ? {
          bottom: -FOCUS_RING_WIDTH,
          left: -FOCUS_RING_WIDTH,
          right: -FOCUS_RING_WIDTH,
          top: -FOCUS_RING_WIDTH,
        }
      : { height: frame.height, left: frame.left, top: frame.top, width: frame.width }

  return (
    <View
      testID={testID}
      pointerEvents='none'
      style={[
        styles.ring,
        boundsStyle,
        { borderColor: currentTheme.primary, borderRadius: radius },
      ]}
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
