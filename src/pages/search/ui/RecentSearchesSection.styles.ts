import { StyleSheet } from 'react-native'
import { FONT_SIZES, INDENTS } from 'shared/ui/theme'

export const styles = StyleSheet.create({
  clear: {
    fontSize: FONT_SIZES.h3,
    fontWeight: '400',
  },
  content: {
    paddingTop: INDENTS.low,
  },
  header: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: INDENTS.high,
    paddingVertical: INDENTS.middle,
  },
  title: {
    fontSize: FONT_SIZES.h3,
    fontWeight: '700',
  },
})
