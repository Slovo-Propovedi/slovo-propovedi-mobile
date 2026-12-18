import { Platform, type StyleProp, StyleSheet, type ViewStyle } from 'react-native'
import { webNoFocusOutlineStyle } from 'shared/ui'

export const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scroll: {
    flex: 1,
  },
})

// Web: browsers make a scrollable container keyboard-focusable, so the
// full-viewport page scroll host would become an invisible tab stop in the
// wide layout, between the tour button and the first section header. Suppress
// its UA focus outline (same precedent as the slider strip host); platform is
// read at call time so the web-only branch is observable in tests.
export const createPageScrollStyle = (backgroundColor: string): StyleProp<ViewStyle> => [
  styles.scroll,
  { backgroundColor },
  Platform.OS === 'web' && webNoFocusOutlineStyle,
]
