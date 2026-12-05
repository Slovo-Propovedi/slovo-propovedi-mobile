import { View } from 'react-native'
import Animated, { type SharedValue, useAnimatedStyle } from 'react-native-reanimated'
import { OnboardingTarget } from 'features/onboarding'
import { SearchBar } from 'features/sermon-search'
import { TouchableButton } from 'shared/ui/touchable-button'
import { styles } from './SearchIslandMorph.styles'

const SEARCH_LABEL = 'Поиск'
const SEARCH_TARGET_ID = 'listen.search-toggle'
// Content and closed circle are visibility-gated together, so they share the
// two a11y values.
const A11Y_IMPORTANT = 'yes'
const A11Y_HIDDEN = 'no-hide-descendants'

/**
 * Everything inside the morphing frame: the input row and the closed-circle
 * hit target. Both stay mounted; only their content opacity and pointer gates
 * follow the morph progress, so the frame never unmounts or hands off.
 * Opening search never focuses the field — the user taps it manually.
 * @param root0 - Component props.
 * @param root0.isOnboardingTargetEnabled - Whether the circle carries the onboarding target.
 * @param root0.isVisible - Whether the search field is visible.
 * @param root0.onFocusChange - Called when the input gains/loses focus.
 * @param root0.onOpenSearch - Opens the search route from the closed circle.
 * @param root0.openProgress - Search morph progress (0 = circle, 1 = pill).
 */
export const SearchIslandContent = ({
  isOnboardingTargetEnabled = true,
  isVisible,
  onFocusChange,
  onOpenSearch,
  openProgress,
}: {
  isOnboardingTargetEnabled?: boolean
  isVisible: boolean
  onFocusChange: (isFocused: boolean) => void
  onOpenSearch: () => void
  openProgress: SharedValue<number>
}) => {
  const contentStyle = useAnimatedStyle(() => ({ opacity: openProgress.value }))

  return (
    <>
      <Animated.View
        style={[styles.content, contentStyle]}
        accessibilityElementsHidden={!isVisible}
        pointerEvents={isVisible ? 'box-none' : 'none'}
        importantForAccessibility={isVisible ? A11Y_IMPORTANT : A11Y_HIDDEN}
      >
        <SearchBar onFocusChange={onFocusChange} />
      </Animated.View>
      <View
        style={styles.tapTargetLayer}
        accessibilityElementsHidden={isVisible}
        pointerEvents={isVisible ? 'none' : 'auto'}
        importantForAccessibility={isVisible ? A11Y_HIDDEN : A11Y_IMPORTANT}
      >
        <OnboardingTarget
          style={styles.tapTargetFill}
          id={isOnboardingTargetEnabled ? SEARCH_TARGET_ID : undefined}
        >
          <TouchableButton
            onPress={onOpenSearch}
            style={styles.tapTargetFill}
            accessibilityLabel={SEARCH_LABEL}
          />
        </OnboardingTarget>
      </View>
    </>
  )
}
