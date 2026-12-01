import { StyleSheet, View } from 'react-native'
import { TRACK_LIST_ITEM_SIZES } from 'entities/track-list'
import { useTheme } from 'shared/ui/theme'

export const SearchRowSeparator = () => {
  const { currentTheme } = useTheme()

  return <View style={[styles.separator, { backgroundColor: currentTheme.surface }]} />
}

const styles = StyleSheet.create({
  separator: {
    height: 1,
    marginLeft: TRACK_LIST_ITEM_SIZES.textColumnLeftOffset,
    // Flush right: the list content has no horizontal padding.
    marginRight: 0,
  },
})
