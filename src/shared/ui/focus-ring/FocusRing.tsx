import { StyleSheet, View } from 'react-native'
import { useTheme } from '../theme/ThemeContext/useTheme'

const FOCUS_RING_WIDTH = 2

export const FOCUS_RING_TEST_ID = 'focus-ring'

// Focus ring drawn as an overlay on top of the focused element.
//
// An outline (or a border on the host) is painted UNDER the element's own
// descendants, so artwork or glyphs cover every straight edge and only the
// corner arcs survive. This View is the focused element's LAST child with a
// higher `zIndex`, so nothing the element renders can paint over the ring.
// Platform gating stays with the caller: web offsets the ring in CSS, iOS keeps
// the system's own focus visuals.
// `radius` matches the radius of the element the ring wraps.
export const FocusRing = ({
  radius,
  testID = FOCUS_RING_TEST_ID,
}: {
  radius: number
  testID?: string
}) => {
  const { currentTheme } = useTheme()

  return (
    <View
      testID={testID}
      pointerEvents='none'
      style={[styles.ring, { borderColor: currentTheme.primary, borderRadius: radius }]}
    />
  )
}

const styles = StyleSheet.create({
  ring: {
    borderWidth: FOCUS_RING_WIDTH,
    bottom: 0,
    left: 0,
    position: 'absolute',
    right: 0,
    top: 0,
    zIndex: 1,
  },
})
