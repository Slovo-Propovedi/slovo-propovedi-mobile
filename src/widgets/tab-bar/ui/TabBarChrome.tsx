import { type ComponentProps, type ReactNode, useCallback } from 'react'
import { Platform } from 'react-native'
import Animated from 'react-native-reanimated'
import { markArrowHintContent, markArrowHintGroup } from 'shared/lib/arrow-group/arrowHint'
import { GlassIsland } from 'shared/ui'
import { type useTabBarArrowGroup } from '../lib/useTabBarArrowGroup'
import { styles } from './styles'

interface TabBarChromeProps {
  arrowGroup: ReturnType<typeof useTabBarArrowGroup>
  containerStyle: ComponentProps<typeof Animated.View>['style']
  isFocused: boolean
  islandAnimatedStyle: ComponentProps<typeof GlassIsland>['animatedStyle']
  islandContent: ReactNode
  isLight: boolean
  isWide: boolean
  rowStyle: ComponentProps<typeof Animated.View>['style']
  searchButton: ReactNode
}

// Outer floating chrome of the tab bar: the arrow-group key handler and ARIA
// tablist wrap both the island (routed tabs + wide search slot) and the compact
// detached search circle, so Left/Right rove all members as one group.
export const TabBarChrome = ({
  arrowGroup,
  containerStyle,
  isFocused,
  islandAnimatedStyle,
  islandContent,
  isLight,
  isWide,
  rowStyle,
  searchButton,
}: TabBarChromeProps) => {
  const markTabbarHint = useCallback((node: unknown) => {
    markArrowHintGroup(node, 'tabbar')
  }, [])
  const markTabbarContent = useCallback((node: unknown) => {
    markArrowHintContent(node, 'tabbar')
  }, [])

  return (
    <Animated.View
      {...arrowGroup.containerProps}
      ref={markTabbarHint}
      style={containerStyle}
      pointerEvents='box-none'
      accessibilityRole={Platform.OS === 'web' ? 'tablist' : undefined}
    >
      <Animated.View style={rowStyle} pointerEvents='box-none'>
        {/* Pass-through host: drags on its padding/gaps reach the list; inert while focused. */}
        <GlassIsland
          isLight={isLight}
          ref={markTabbarContent}
          animatedStyle={islandAnimatedStyle}
          pointerEvents={isFocused ? 'none' : 'box-none'}
          hostStyle={[styles.floatingIsland, isWide && styles.floatingIslandElevated]}
        >
          {islandContent}
        </GlassIsland>
      </Animated.View>
      {searchButton}
    </Animated.View>
  )
}
