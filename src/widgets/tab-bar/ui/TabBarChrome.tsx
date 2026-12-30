import { useAtom } from '@reatom/npm-react'
import { type ComponentProps, type ReactNode, useCallback, useEffect, useRef } from 'react'
import { Platform } from 'react-native'
import Animated from 'react-native-reanimated'
import { markArrowHintContent, syncArrowHintGroup } from 'shared/lib/arrow-group/arrowHint'
import { markMergedBottomBar, markWideTabbar } from 'shared/lib/tab-cycle'
import { GlassIsland } from 'shared/ui'
import { type useTabBarArrowGroup } from '../lib/useTabBarArrowGroup'
import { isOneLineBarAtom } from '../model/barMorph'
import { styles } from './styles'

interface TabBarChromeProps {
  arrowGroup: ReturnType<typeof useTabBarArrowGroup>
  containerStyle: ComponentProps<typeof Animated.View>['style']
  isArrowHintEnabled: boolean
  isFocused: boolean
  islandAnimatedStyle: ComponentProps<typeof GlassIsland>['animatedStyle']
  islandBlurSize: ComponentProps<typeof GlassIsland>['blurSize']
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
  isArrowHintEnabled,
  isFocused,
  islandAnimatedStyle,
  islandBlurSize,
  islandContent,
  isLight,
  isWide,
  rowStyle,
  searchButton,
}: TabBarChromeProps) => {
  const containerRef = useRef<unknown>(null)
  const setContainerRef = useCallback((node: unknown) => {
    containerRef.current = node
  }, [])
  const markTabbarContent = useCallback((node: unknown) => {
    markArrowHintContent(node, 'tabbar')
  }, [])
  const [isOneLineBar] = useAtom(isOneLineBarAtom)
  const isMerged = !isWide && isOneLineBar

  // Pose markers live on the container only while the arrow group roves (the
  // collapsed circle owns no arrows, so it shows no chip): the compact merged
  // bottom line sorts its stops visually and the wide top bar keeps the top-row
  // left-to-right order for the Tab cycle.
  useEffect(() => {
    const node = containerRef.current
    if (node === null) return
    syncArrowHintGroup(node, isArrowHintEnabled ? 'tabbar' : null)
    markMergedBottomBar(node, isMerged)
    markWideTabbar(node, isWide)

    return () => {
      syncArrowHintGroup(node, null)
      markMergedBottomBar(node, false)
      markWideTabbar(node, false)
    }
  }, [isArrowHintEnabled, isMerged, isWide])

  return (
    <Animated.View
      {...arrowGroup.containerProps}
      ref={setContainerRef}
      style={containerStyle}
      pointerEvents='box-none'
      accessibilityRole={Platform.OS === 'web' ? 'tablist' : undefined}
    >
      <Animated.View style={rowStyle} pointerEvents='box-none'>
        {/* Pass-through host: drags on its padding/gaps reach the list; inert while focused. */}
        <GlassIsland
          isLight={isLight}
          ref={markTabbarContent}
          blurSize={islandBlurSize}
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
