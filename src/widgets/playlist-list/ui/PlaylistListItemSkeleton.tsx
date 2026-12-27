import { StyleSheet, View } from 'react-native'
import Animated from 'react-native-reanimated'
import { getListItemCardArtworkSize } from 'entities/list-item'
import { useLayoutBaseWidth } from 'shared/ui/layout'
import { useSkeletonPulse } from 'shared/ui/skeleton/useSkeletonPulse'
import { FONT_SIZES, INDENTS, RADIUSES, useTheme } from 'shared/ui/theme'

// Тот же самополярный card-ряд, что у `PlaylistListItem`: гуттер 12 + паддинг
// 12, стандартный слот обложки и колонка текста из пульсирующих полос.
export const PlaylistListItemSkeleton = () => {
  const { currentTheme } = useTheme()
  const { pulseStyle } = useSkeletonPulse()
  const baseWidth = useLayoutBaseWidth()
  const artworkSize = getListItemCardArtworkSize(baseWidth)

  return (
    <Animated.View
      testID='playlist-list-item-skeleton'
      style={[styles.card, pulseStyle, { pointerEvents: 'none' }]}
    >
      <View
        testID='playlist-list-item-skeleton-artwork'
        style={[
          styles.artwork,
          { backgroundColor: currentTheme.card, height: artworkSize, width: artworkSize },
        ]}
      />
      <View style={styles.texts}>
        <View
          testID='playlist-list-item-skeleton-title'
          style={[styles.titleBar, { backgroundColor: currentTheme.card }]}
        />
        <View style={[styles.subtitleBar, { backgroundColor: currentTheme.card }]} />
      </View>
    </Animated.View>
  )
}

const styles = StyleSheet.create({
  artwork: {
    borderRadius: RADIUSES.low,
  },
  card: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: INDENTS.medium,
    marginHorizontal: INDENTS.middle,
    paddingHorizontal: INDENTS.middle,
    paddingVertical: INDENTS.medium,
  },
  subtitleBar: {
    borderRadius: RADIUSES.low,
    height: FONT_SIZES.md,
    marginTop: INDENTS.low,
    width: '40%',
  },
  texts: {
    flex: 1,
  },
  titleBar: {
    borderRadius: RADIUSES.low,
    height: FONT_SIZES.h3,
    width: '60%',
  },
})
