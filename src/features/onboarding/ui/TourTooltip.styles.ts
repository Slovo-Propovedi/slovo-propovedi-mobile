import { StyleSheet } from 'react-native'
import { FONT_SIZES, INDENTS, RADIUSES } from 'shared/ui/theme'

export const styles = StyleSheet.create({
  buttons: {
    flexDirection: 'row',
    gap: INDENTS.medium,
    justifyContent: 'flex-end',
    marginTop: INDENTS.high,
  },
  card: {
    borderRadius: RADIUSES.high,
    padding: INDENTS.high,
  },
  counter: {
    fontSize: FONT_SIZES.sm,
    marginTop: INDENTS.medium,
  },
  header: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  hint: {
    flexShrink: 1,
    fontSize: FONT_SIZES.sm,
    textAlign: 'right',
  },
  primaryButton: {
    alignItems: 'center',
    borderRadius: RADIUSES.low,
    justifyContent: 'center',
    paddingHorizontal: INDENTS.high,
    paddingVertical: INDENTS.middle,
  },
  primaryText: {
    fontSize: FONT_SIZES.base,
    fontWeight: 'bold',
  },
  secondaryButton: {
    alignItems: 'center',
    borderRadius: RADIUSES.low,
    justifyContent: 'center',
    paddingHorizontal: INDENTS.high,
    paddingVertical: INDENTS.middle,
  },
  secondaryText: {
    fontSize: FONT_SIZES.base,
  },
  text: {
    fontSize: FONT_SIZES.base,
    marginTop: INDENTS.low,
  },
  title: {
    flex: 1,
    fontSize: FONT_SIZES.lg,
    fontWeight: 'bold',
  },
})
