import { StyleSheet, View } from 'react-native'
import { getTextColumnLeftOffset, ROW_HORIZONTAL_MARGIN } from 'entities/track-list'
import { useTheme } from 'shared/ui/theme'

export const SearchRowSeparator = ({
  rowGutter = ROW_HORIZONTAL_MARGIN,
}: {
  rowGutter?: number
} = {}) => {
  const { currentTheme } = useTheme()

  return (
    <View
      style={[
        styles.separator,
        {
          backgroundColor: currentTheme.surface,
          marginLeft: getTextColumnLeftOffset(rowGutter),
        },
      ]}
    />
  )
}

const styles = StyleSheet.create({
  separator: {
    height: 1,
    // Flush right: the list content has no horizontal padding.
    marginRight: 0,
  },
})
