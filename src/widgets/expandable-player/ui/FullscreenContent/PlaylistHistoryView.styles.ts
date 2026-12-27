import { StyleSheet } from 'react-native'
import { FONT_SIZES, INDENTS } from 'shared/ui/theme'

export const playlistHistoryStyles = StyleSheet.create({
  container: {
    flex: 1,
    overflow: 'hidden',
  },
  emptyBody: {
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: INDENTS.high,
  },
  emptyContainer: {
    flex: 1,
  },
  emptyText: {
    fontSize: FONT_SIZES.base,
    textAlign: 'center',
  },
})
