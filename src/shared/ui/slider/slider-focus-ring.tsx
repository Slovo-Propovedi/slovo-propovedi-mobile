import { Platform, StyleSheet, View } from 'react-native'
import { useTheme } from '../theme/ThemeContext/useTheme'

const FOCUS_RING_WIDTH = 2

export const SLIDER_FOCUS_RING_TEST_ID = 'slider-focus-ring'

// Focus ring drawn as an overlay on top of the focused element.
//
// An outline (or a border on the host) is painted UNDER the element's own
// descendants, so the artwork of a slide covers every straight edge and only
// the corner arcs survive. This View is the focused element's LAST child with a
// higher `zIndex`, so nothing the element renders can paint over the ring.
// Web only: native focus is the system's business and never mounts it.
// `radius` matches the radius of the element the ring wraps.
export const SliderFocusRing = ({ radius }: { radius: number }) => {
  const { currentTheme } = useTheme()

  if (Platform.OS !== 'web') return null

  return (
    <View
      pointerEvents='none'
      testID={SLIDER_FOCUS_RING_TEST_ID}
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
