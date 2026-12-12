import { StyleSheet } from 'react-native'
import { FONT_SIZES } from 'shared/ui/theme'

export const expandedTrackStyles = StyleSheet.create({
  timeText: {
    color: '#9ca3af',
    fontSize: FONT_SIZES.sm,
    width: 50,
  },

  // The duration label closes the time row, so its ink must end at the row's
  // right edge to sit on the progress bar's end.
  timeTextEnd: {
    textAlign: 'right',
  },
})
