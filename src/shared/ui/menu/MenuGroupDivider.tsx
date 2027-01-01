import { StyleSheet, View } from 'react-native'
import { MENU_CONTENT_INSET } from './menuConstants'

/**
 * Hairline divider between adjacent menu rows, inset from both edges by the
 * menu content inset: the divider span. Row content is inset a further extra
 * amount inside that span, so the line extends past the icon edge on the left
 * and past the text on the right (iOS Music); the primary grid's content spans
 * the span flush. Drawn in the theme text colour at a low opacity so it reads
 * as a subtle separator in both themes.
 * @param props - Divider colour from the active theme.
 * @param props.color - Theme colour of the separator line.
 */
export const MenuGroupDivider = ({ color }: { color: string }) => (
  <View testID='menu-group-divider' style={[styles.divider, { backgroundColor: color }]} />
)

const styles = StyleSheet.create({
  divider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: MENU_CONTENT_INSET,
    marginRight: MENU_CONTENT_INSET,
    opacity: 0.15,
  },
})
