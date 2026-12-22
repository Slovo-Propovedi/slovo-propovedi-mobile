import { type Ref } from 'react'
import { View, type ViewInstance } from 'react-native'
import { type SharedValue } from 'react-native-reanimated'
import { OnboardingTarget } from 'features/onboarding'
import { useOpenSearch } from 'features/sermon-search'
import { type ArrowItemDpadRoutes } from 'shared/lib/arrow-group'
import { type SlotCapsuleMotion } from '../lib/capsuleTravel'
import { SEARCH_ROUTE_NAME } from '../lib/getVisibleTabRoutes'
import { styles } from './styles'
import { TabButton } from './TabButton'
import { TabSlot } from './TabSlot'

// Same onboarding target as the compact search circle: the slot carries it
// while the bar is expanded and the circle takes it over once the bar folds, so
// the id is registered by exactly one affordance at a time.
const SEARCH_TARGET_ID = 'listen.search-toggle'
const SEARCH_LABEL = 'Поиск'

// Search affordance folded INTO the tab island as a full-width trailing tab
// (Apple Music iPad style). Wide always shows it; compact renders it while the
// bar is expanded and hands the row over to the separate circle when the bar
// folds. The slot morphs with the tabs and shares their width, icon and label.
export const TabIslandSearchSlot = ({
  capsuleMotion,
  dpadFocus,
  expandedWidth,
  isActive,
  isCollapsed,
  isDetached = false,
  isSettledCollapsed,
  isSettledOneLine,
  isWideLayout,
  itemRef,
  oneLineProgress,
  progress,
  tabIndex,
}: {
  /** Traveling capsule geometry for the search slot's reaction. */
  capsuleMotion?: SlotCapsuleMotion
  dpadFocus?: ArrowItemDpadRoutes
  expandedWidth: number
  /** The search route is focused: paint the active-tab capsule on the slot. */
  isActive: boolean
  isCollapsed: boolean
  /**
   * Compact: the search button moved to the row layer (the detached button),
   * so the slot keeps only its width as a layout spacer.
   */
  isDetached?: boolean
  isSettledCollapsed: boolean
  isSettledOneLine: boolean
  /** Wide layout: the search slot matches the slim constant island height. */
  isWideLayout: boolean
  /** DOM node of the search slot button: the tab bar arrow group member. */
  itemRef?: Ref<ViewInstance>
  oneLineProgress: SharedValue<number>
  progress: SharedValue<number>
  /** Web roving tab stop: 0 only while search owns the active destination. */
  tabIndex: -1 | 0
}) => {
  const openSearch = useOpenSearch()

  const slotProps = {
    expandedWidth,
    isActive: false,
    isCollapsed,
    isSettledCollapsed,
    isSettledOneLine,
    isWideLayout,
    oneLineProgress,
    progress,
  } as const

  if (isDetached) return <TabSlot {...slotProps} />

  return (
    <TabSlot {...slotProps}>
      <View
        style={styles.tabButton}
        // The slot stays mounted while folded (it fades with the island), so
        // assistive tech must not reach the invisible duplicate button.
        accessibilityElementsHidden={isSettledCollapsed}
        importantForAccessibility={isSettledCollapsed ? 'no-hide-descendants' : 'auto'}
      >
        <OnboardingTarget
          style={styles.tabButton}
          id={isSettledCollapsed ? undefined : SEARCH_TARGET_ID}
        >
          <TabButton
            isSearchSlot
            itemRef={itemRef}
            isActive={isActive}
            tabIndex={tabIndex}
            onPress={openSearch}
            dpadFocus={dpadFocus}
            collapseProgress={progress}
            isWideLayout={isWideLayout}
            capsuleMotion={capsuleMotion}
            routeName={SEARCH_ROUTE_NAME}
            accessibilityLabel={SEARCH_LABEL}
            oneLineProgress={oneLineProgress}
            isBarVisuallyCollapsed={isCollapsed}
          />
        </OnboardingTarget>
      </View>
    </TabSlot>
  )
}
