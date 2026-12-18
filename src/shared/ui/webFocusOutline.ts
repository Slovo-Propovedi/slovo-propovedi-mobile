import { Platform, type PressableProps, type StyleProp, type ViewStyle } from 'react-native'

// Web: react-native-web renders interactive roles as real DOM controls, and the
// browser paints its own :focus-visible ring on them. The app draws its focus
// indicators itself (overlay FocusRing and slider rings), so the UA ring must
// not stack a second outline on top. Native platforms never apply this style.
export const webNoFocusOutlineStyle: ViewStyle = { outlineStyle: 'none' }

/**
 * Excludes a scrollable content host from the web Tab order and suppresses
 * its UA focus outline: browsers make scroll containers keyboard-focusable,
 * so an unguarded host becomes an invisible Tab stop. Platform is read at call
 * time so the web-only branch is observable in tests; native is untouched.
 * @param style - Existing host style to keep and merge with outline suppression.
 * @returns Web-only props; empty (or the original style) on native.
 */
export const webScrollHostProps = (
  style?: StyleProp<ViewStyle>,
): { style?: StyleProp<ViewStyle>; tabIndex?: -1 } => {
  if (Platform.OS !== 'web') return style === undefined ? {} : { style }
  if (style === undefined) return { style: webNoFocusOutlineStyle, tabIndex: -1 }

  return { style: [style, webNoFocusOutlineStyle], tabIndex: -1 }
}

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
