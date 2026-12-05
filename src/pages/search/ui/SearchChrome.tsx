import { StyleSheet } from 'react-native'
import Animated, { type useAnimatedStyle } from 'react-native-reanimated'
import { ScreenTitleRow } from 'shared/ui'

// The home-only chrome above the page field: just the «Поиск» title. It folds
// away as the results pose settles, which lets the field slide up without ever
// changing its container. The scope select lives below the field now.
export const SearchChrome = ({
  isHidden,
  titleStyle,
}: {
  isHidden: boolean
  titleStyle: ReturnType<typeof useAnimatedStyle>
}) => {
  if (isHidden) return null

  return (
    <Animated.View testID='search-title-block' style={[styles.clip, titleStyle]}>
      {/* The morph folds this row over a fixed 48dp height: cap the system font
          scale (the tab-bar precedent) so a large font never clips the title. */}
      <ScreenTitleRow title='Поиск' maxFontSizeMultiplier={1.2} />
    </Animated.View>
  )
}

const styles = StyleSheet.create({
  clip: {
    overflow: 'hidden',
  },
})
