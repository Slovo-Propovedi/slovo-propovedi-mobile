import { ActivityIndicator, StyleSheet, View } from 'react-native'
import { useScreenChromePadding } from 'shared/ui/layout'
import { INDENTS, useTheme } from 'shared/ui/theme'

/**
 * Footer loading indicator of the preacher page: a small spinner above the
 * bottom chrome while the next sermon page loads on scroll.
 */
export const PreacherPlaylistLoadingFooter = () => {
  const { currentTheme } = useTheme()
  const { bottomChromeHeight } = useScreenChromePadding()

  return (
    <View
      pointerEvents='none'
      style={[styles.container, { bottom: bottomChromeHeight + INDENTS.low }]}
    >
      <ActivityIndicator size='small' color={currentTheme.primary} />
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    left: 0,
    position: 'absolute',
    right: 0,
    zIndex: 1,
  },
})
