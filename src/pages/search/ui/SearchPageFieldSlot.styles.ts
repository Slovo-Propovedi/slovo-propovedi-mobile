import { StyleSheet } from 'react-native'
import { INDENTS, RADIUSES } from 'shared/ui/theme'

export const styles = StyleSheet.create({
  field: {
    alignItems: 'center',
    borderRadius: RADIUSES.round,
    flexDirection: 'row',
    // Grow/shrink, not `flex`: its flexBasis 0 would override the explicit height.
    flexGrow: 1,
    flexShrink: 1,
    gap: INDENTS.lowest,
    paddingLeft: INDENTS.middle,
    // The row pins the circle absolutely; the growing field must paint over the
    // fading circle instead of leaving it visible in the overlap.
    zIndex: 1,
  },
  wrapper: { flex: 1 },
  // Wide: the scope pill on the right owns the trailing page gutter.
  wrapperInline: { marginLeft: INDENTS.high },
  // Compact: the field row owns both page gutters, exactly as before.
  wrapperPage: { marginHorizontal: INDENTS.high },
})
