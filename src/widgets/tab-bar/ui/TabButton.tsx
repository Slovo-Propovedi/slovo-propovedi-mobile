import { type Ref } from 'react'
import { Text, type ViewInstance } from 'react-native'
import Animated, {
  type SharedValue,
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated'
import { usePageDownFocusTarget } from 'shared/lib/list-navigation'
import { FocusRing } from 'shared/ui'
import { RADIUSES, useTheme } from 'shared/ui/theme'
import { TouchableButton } from 'shared/ui/touchable-button'
import { type SlotCapsuleMotion } from '../lib/capsuleTravel'
import { getTabItemStyle } from '../lib/getBarMorphStyles'
import { getTabIconOffset } from '../lib/getTabItemStyle'
import { getTabA11yProps } from '../lib/tabA11y'
import { useTabFocusRing } from '../lib/useTabFocusRing'
import { highlightStyles } from './highlightStyles'
import { styles } from './styles'
import { TabIcon } from './TabIcon'
import { getTabLabel } from './tabLabels'
import { useSlotHighlightStyles } from './useSlotHighlightStyles'

const AnimatedText = Animated.createAnimatedComponent(Text)

export const TabButton = ({
  accessibilityLabel,
  capsuleMotion,
  collapseProgress,
  isActive,
  isBarVisuallyCollapsed = false,
  isDisabled,
  isSearchSlot = false,
  isWideLayout = false,
  itemRef,
  oneLineProgress,
  onPress,
  routeName,
  tabIndex,
}: {
  /** Explicit control name; otherwise it is derived from the icon + label. */
  accessibilityLabel?: string
  /** The traveling capsule geometry this slot reacts to (absent outside the bar). */
  capsuleMotion?: SlotCapsuleMotion
  collapseProgress?: SharedValue<number>
  isActive: boolean
  isBarVisuallyCollapsed?: boolean
  isDisabled?: boolean
  /** The search slot: wide renders it icon-only, without the «Поиск» label. */
  isSearchSlot?: boolean
  /** Wide layout: the island is pinned to its slim constant height. */
  isWideLayout?: boolean
  /** Web roving focus: callback ref of this tab's DOM button. */
  itemRef?: Ref<ViewInstance>
  oneLineProgress: SharedValue<number>
  onPress: () => void
  routeName: string
  /** Web roving tab stop: 0 only for the active tab, -1 for the rest. */
  tabIndex?: -1 | 0
}) => {
  const { currentTheme } = useTheme()
  const fallbackProgress = useSharedValue(0)
  const labelProgress = collapseProgress ?? fallbackProgress
  const labelStyle = useAnimatedStyle(() => ({ opacity: 1 - labelProgress.value }))
  const itemStyle = useAnimatedStyle(() =>
    getTabItemStyle(labelProgress.value, oneLineProgress.value, isWideLayout),
  )
  const iconStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: getTabIconOffset(labelProgress.value) }],
  }))
  const { colorStyle, pulseStyle } = useSlotHighlightStyles({
    collapseProgress: labelProgress,
    isActive,
    isDisabled: isDisabled ?? false,
    motion: capsuleMotion,
    palette: {
      muted: currentTheme.textMuted,
      primary: currentTheme.primary,
      text: currentTheme.text,
    },
  })
  // Wide splits the affordance: tabs are label-only (Apple Music top bar), the
  // search slot is icon-only. Compact keeps the stacked icon + label.
  const isWideTab = isWideLayout && !isSearchSlot
  const isWideSearch = isWideLayout && isSearchSlot
  const buttonStyle = [styles.tabButton, isDisabled && styles.disabledTabButton]
  const focusRing = useTabFocusRing()
  const pageDownTarget = usePageDownFocusTarget()

  return (
    <TouchableButton
      ref={itemRef}
      onPress={onPress}
      focusRingDisabled
      tabIndex={tabIndex}
      {...getTabA11yProps(isActive)}
      style={buttonStyle}
      onBlur={focusRing.onBlur}
      onFocus={focusRing.onFocus}
      nextFocusDown={pageDownTarget}
      accessibilityLabel={accessibilityLabel}
      activeOpacity={isActive ? 1 : undefined}
      // Switching tabs stays silent here: the capsule's landing cue is the one
      // haptic for that gesture. Only the collapsed circle's expand tap keeps
      // its press pulse, since it does not travel anywhere.
      hapticDisabled={!(isActive && isBarVisuallyCollapsed)}
    >
      <Animated.View style={[styles.tabItem, itemStyle, pulseStyle]}>
        {!isWideTab && (
          // Wide has no stacked label to make room for, so the icon keeps an
          // explicit zero lift and stays centred in the slim slot.
          <Animated.View style={isWideLayout ? highlightStyles.wideIconCentered : iconStyle}>
            <TabIcon isActive={isActive} routeName={routeName} colorStyle={colorStyle} />
          </Animated.View>
        )}
        {!isWideSearch && (
          <AnimatedText
            numberOfLines={1}
            maxFontSizeMultiplier={1.2}
            style={[isWideTab ? highlightStyles.wideLabel : styles.tabText, colorStyle, labelStyle]}
          >
            {getTabLabel(routeName)}
          </AnimatedText>
        )}
      </Animated.View>
      {/* The slot's own ring instead of the primitive's: focus that the route
          tracker attributes to a navigation restoration mounts none. */}
      {focusRing.isFocused ? <FocusRing radius={RADIUSES.round} /> : null}
    </TouchableButton>
  )
}
