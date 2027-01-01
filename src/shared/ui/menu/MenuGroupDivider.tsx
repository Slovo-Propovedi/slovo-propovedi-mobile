import { StyleSheet, View } from 'react-native'

// Aligned with the row title: row padding (16) + icon column (24) + its gap (12).
const DIVIDER_LEFT_INSET = 52

/**
 * Hairline divider between adjacent menu rows, inset from the left edge like
 * the row titles (iOS Music menu inset); drawn in the theme text colour at a
 * low opacity so it reads as a subtle separator in both themes.
 * @param props - Divider colour from the active theme.
 * @param props.color - Theme colour of the separator line.
 */
export const MenuGroupDivider = ({ color }: { color: string }) => (
  <View testID='menu-group-divider' style={[styles.divider, { backgroundColor: color }]} />
)

const styles = StyleSheet.create({
  divider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: DIVIDER_LEFT_INSET,
    opacity: 0.15,
  },
})
