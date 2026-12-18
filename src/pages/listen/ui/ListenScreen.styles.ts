import { type StyleProp, StyleSheet, type ViewStyle } from 'react-native'

export const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scroll: {
    flex: 1,
  },
})

// The web scroll-host guard (tabIndex + UA outline suppression) is attached by
// `webScrollHostProps`; this builder only keeps the page's own layout/theme.
export const createPageScrollStyle = (backgroundColor: string): StyleProp<ViewStyle> => [
  styles.scroll,
  { backgroundColor },
]
