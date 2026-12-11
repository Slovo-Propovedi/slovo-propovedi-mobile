import { StyleSheet } from 'react-native'
import { INDENTS } from 'shared/ui/theme'

// Progress block: the bar owns the full width and the times sit under it in a
// single row (elapsed/remaining on the left, total duration on the right).
export const expandedProgressStyles = StyleSheet.create({
  progressBarSlot: {
    width: '100%',
  },
  progressSection: {
    marginBottom: INDENTS.high,
  },
  progressTimeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: INDENTS.low,
  },
})
