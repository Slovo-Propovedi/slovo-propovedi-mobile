import { type ViewStyle } from 'react-native'

// Web: react-native-web renders interactive roles as real DOM controls, and the
// browser paints its own :focus-visible ring on them. The app draws its focus
// indicators itself (slider overlay rings, list-row tint), so the UA ring must
// not stack a second outline on top. Native platforms never apply this style.
export const webNoFocusOutlineStyle: ViewStyle = { outlineStyle: 'none' }
