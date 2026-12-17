import { Platform, type PressableProps, type ViewStyle } from 'react-native'

// Web: react-native-web renders interactive roles as real DOM controls, and the
// browser paints its own :focus-visible ring on them. The app draws its focus
// indicators itself (overlay FocusRing and slider rings), so the UA ring must
// not stack a second outline on top. Native platforms never apply this style.
export const webNoFocusOutlineStyle: ViewStyle = { outlineStyle: 'none' }

/**
 * Applies the web UA-outline suppression to a Pressable style, preserving
 * both static styles and state-callback styles.
 * @param style - Caller style.
 * @returns Style with outline suppression on web, untouched on native.
 */
export const withWebNoFocusOutline = (style: PressableProps['style']): PressableProps['style'] => {
  if (Platform.OS !== 'web') return style
  if (typeof style === 'function') return state => [style(state), webNoFocusOutlineStyle]

  return [style, webNoFocusOutlineStyle]
}
