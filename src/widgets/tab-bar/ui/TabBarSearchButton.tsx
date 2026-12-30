import { useAtom } from '@reatom/npm-react'
import { useWindowDimensions, View } from 'react-native'
import Animated, { type SharedValue } from 'react-native-reanimated'
import { OnboardingTarget } from 'features/onboarding'
import { useOpenSearch } from 'features/sermon-search'
import { useLayoutEffectSharedValue } from 'shared/lib/hooks/useLayoutEffectSharedValue'
import { GlassSurface } from 'shared/ui'
import { CONTENT_COLUMN_WIDTH, tabBarHeightAtom, useLayoutBaseWidth } from 'shared/ui/layout'
import { RADIUSES, useTheme } from 'shared/ui/theme'
import { type SlotCapsuleMotion } from '../lib/capsuleTravel'
import { SEARCH_ROUTE_NAME } from '../lib/getVisibleTabRoutes'
import { getSearchSlotTabIndex } from '../lib/tabBarTabStops'
import { useSearchSeparation } from '../lib/useSearchSeparation'
import { type useTabBarArrowGroup } from '../lib/useTabBarArrowGroup'
import { ActiveTabCapsule } from './ActiveTabCapsule'
import { searchButtonStyles } from './searchButtonStyles'
import { styles } from './styles'
import { TabButton } from './TabButton'

// Same onboarding target the wide slot registers: exactly one compact search
// affordance exists now (the moving button), so the id is never duplicated.
const SEARCH_TARGET_ID = 'listen.search-toggle'
const SEARCH_LABEL = 'Поиск'

interface SearchButtonMorph {
  /** Expanded width of the whole tab island (its glass silhouette). */
  expandedIslandWidth: number
  expandedSearchWidth: number
  expandedTabWidth: number
  /** Live collapse flag: gates the collapsed-tap haptic. */
  isCollapsed: boolean
  /** Height axis of the bar (the button height follows the island height). */
  oneLineProgress: SharedValue<number>
  /** Shape axis: doubles as the separation of the button from the island. */
  progress: SharedValue<number>
}

// The compact search affordance. One element travels between the in-island
// search slot and the separate circle: as the tab island folds, the button
// TEARS OFF (rightwards/shrinking), takes over the substrate the moment the
// island uncovers it; expanding glues it back into the island's clipping content.
export const TabBarSearchButton = ({
  arrowGroup,
  capsuleMotion,
  isActive,
  morph,
  routeCount,
}: {
  /** Tab-bar arrow group: roving ref and native wrap routes. */
  arrowGroup: ReturnType<typeof useTabBarArrowGroup>
  /** Traveling-capsule geometry for this slot's label/icon reaction. */
  capsuleMotion?: SlotCapsuleMotion
  /** Search owns the active route: the collapsed circle paints the highlight. */
  isActive: boolean
  /** Live tab-island morph: its shape axis doubles as the separation. */
  morph: SearchButtonMorph
  /** Visible routed tabs before the search slot. */
  routeCount: number
}) => {
  const dpadFocus = arrowGroup.getItemDpadFocus(routeCount)
  const itemRef = arrowGroup.getItemRef(routeCount)
  const { width: screenWidth } = useWindowDimensions()
  // Sizes (slots, circle anchor) come from the frozen layout base; the live
  // window only centres the row, so a rotation moves the chrome without
  // resizing any JS-derived geometry. The wrapper is the SAME column the
  // islands row is centred in, so the circle is positioned natively.
  const baseWidth = useLayoutBaseWidth()
  // The button's rect is derived from the window at render; the animated style
  // reads pre-paint channels so a real resize never animates the previous width.
  const expandedIslandWidthShared = useLayoutEffectSharedValue(morph.expandedIslandWidth)
  const expandedSearchWidthShared = useLayoutEffectSharedValue(morph.expandedSearchWidth)
  const expandedTabWidthShared = useLayoutEffectSharedValue(morph.expandedTabWidth)
  const contentWidthShared = useLayoutEffectSharedValue(baseWidth)
  const screenWidthShared = useLayoutEffectSharedValue(screenWidth)
  const { isLight } = useTheme()
  const [tabBarHeight] = useAtom(tabBarHeightAtom)
  // The circle's bottom derives from the row height; a derived-height update
  // (layout-mode flip) must move it in the same commit as its width and left,
  // not through a worklet closure re-registered after the commit. Same
  // pre-paint mirror the player uses.
  const tabBarHeightShared = useLayoutEffectSharedValue(tabBarHeight)
  const openSearch = useOpenSearch()
  const { buttonStyle, capsuleStyle, glassStyle } = useSearchSeparation({
    contentWidth: contentWidthShared,
    expandedIslandWidth: expandedIslandWidthShared,
    expandedSearchWidth: expandedSearchWidthShared,
    expandedTabWidth: expandedTabWidthShared,
    oneLineProgress: morph.oneLineProgress,
    routeCount,
    screenWidth: screenWidthShared,
    separation: morph.progress,
    tabBarHeight: tabBarHeightShared,
  })

  return (
    <View pointerEvents='box-none' style={searchButtonStyles.layer}>
      <View
        pointerEvents='box-none'
        style={[searchButtonStyles.column, { maxWidth: Math.min(baseWidth, CONTENT_COLUMN_WIDTH) }]}
      >
        <Animated.View style={[searchButtonStyles.host, buttonStyle]}>
          {/* Own glass: invisible on the island, fully opaque at the circle. */}
          <Animated.View pointerEvents='none' style={[searchButtonStyles.glass, glassStyle]}>
            <GlassSurface isLight={isLight} radius={RADIUSES.round} />
          </Animated.View>
          {isActive && <ActiveTabCapsule style={[searchButtonStyles.capsule, capsuleStyle]} />}
          <View style={searchButtonStyles.content}>
            <OnboardingTarget id={SEARCH_TARGET_ID} style={styles.tabButton}>
              <TabButton
                isSearchSlot
                itemRef={itemRef}
                isActive={isActive}
                onPress={openSearch}
                isWideLayout={false}
                dpadFocus={dpadFocus}
                capsuleMotion={capsuleMotion}
                routeName={SEARCH_ROUTE_NAME}
                collapseProgress={morph.progress}
                accessibilityLabel={SEARCH_LABEL}
                oneLineProgress={morph.oneLineProgress}
                isBarVisuallyCollapsed={morph.isCollapsed}
                tabIndex={getSearchSlotTabIndex(isActive)}
              />
            </OnboardingTarget>
          </View>
        </Animated.View>
      </View>
    </View>
  )
}
