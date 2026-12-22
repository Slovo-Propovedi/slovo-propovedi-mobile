import { type Ref } from 'react'
import { type ViewInstance } from 'react-native'
import { type SharedValue } from 'react-native-reanimated'
import { OnboardingTarget } from 'features/onboarding'
import { type ArrowItemDpadRoutes } from 'shared/lib/arrow-group'
import { type SlotCapsuleMotion } from '../lib/capsuleTravel'
import { styles } from './styles'
import { TabButton } from './TabButton'
import { TabSlot } from './TabSlot'

// One regular tab: its morphed slot plus the in-slot button and onboarding
// target. Kept separate from the bar so the bar reads as layout composition.
export const TabBarTab = ({
  capsuleMotion,
  dpadFocus,
  expandedWidth,
  isActiveSlot,
  isBarCollapsed,
  isDisabled,
  isHighlighted,
  isSettledCollapsed,
  isSettledOneLine,
  isWideLayout,
  itemRef,
  oneLineProgress,
  onPress,
  progress,
  routeName,
  tabIndex,
}: {
  /** Traveling capsule geometry for this slot's label/icon reaction. */
  capsuleMotion?: SlotCapsuleMotion
  dpadFocus?: ArrowItemDpadRoutes
  expandedWidth: number
  isActiveSlot: boolean
  isBarCollapsed: boolean
  isDisabled: boolean
  /** Search is the active destination, so the fallback circle tab is not. */
  isHighlighted: boolean
  isSettledCollapsed: boolean
  isSettledOneLine: boolean
  /** Wide layout: the island and its slots read the slim constant height. */
  isWideLayout: boolean
  itemRef?: Ref<ViewInstance>
  oneLineProgress: SharedValue<number>
  onPress: () => void
  progress: SharedValue<number>
  routeName: string
  tabIndex?: -1 | 0
}) => (
  <TabSlot
    progress={progress}
    isActive={isActiveSlot}
    isWideLayout={isWideLayout}
    isCollapsed={isBarCollapsed}
    expandedWidth={expandedWidth}
    oneLineProgress={oneLineProgress}
    isSettledOneLine={isSettledOneLine}
    isSettledCollapsed={isSettledCollapsed}
  >
    <OnboardingTarget id={`tab.${routeName}`} style={styles.tabButton}>
      <TabButton
        onPress={onPress}
        itemRef={itemRef}
        tabIndex={tabIndex}
        dpadFocus={dpadFocus}
        routeName={routeName}
        isDisabled={isDisabled}
        isActive={isHighlighted}
        isWideLayout={isWideLayout}
        collapseProgress={progress}
        capsuleMotion={capsuleMotion}
        oneLineProgress={oneLineProgress}
        isBarVisuallyCollapsed={isBarCollapsed}
      />
    </OnboardingTarget>
  </TabSlot>
)
