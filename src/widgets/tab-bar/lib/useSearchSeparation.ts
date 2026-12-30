import { type SharedValue, useAnimatedStyle } from 'react-native-reanimated'
import { clampProgress } from './getIslandMath'
import { getSearchButtonGeometry } from './getSearchButtonGeometry'

interface SearchSeparationInput {
  /** Pre-paint chrome content width the slots are sized from (the layout base). */
  contentWidth: SharedValue<number>
  /** Pre-paint expanded width of the whole tab island (its glass silhouette). */
  expandedIslandWidth: SharedValue<number>
  /** Expanded width of the search slot inside the compact island. */
  expandedSearchWidth: SharedValue<number>
  /** Expanded width of one routed tab slot. */
  expandedTabWidth: SharedValue<number>
  /** Height axis of the bar (the button height follows the island height). */
  oneLineProgress: SharedValue<number>
  /** Visible routed tabs before the search slot. */
  routeCount: number
  /** Pre-paint window width channel (written before paint on rotation). */
  screenWidth: SharedValue<number>
  /** Shape axis: 0 = in-island slot, 1 = detached search circle. */
  separation: SharedValue<number>
  /** Pre-paint mirror of the measured tab row (the circle's bottom line). */
  tabBarHeight: SharedValue<number>
}

// Animated surfaces of the one detached search button.
//
// `buttonStyle` interpolates the element's rect between the in-island slot and
// the search circle; `glassStyle` carries the button's OWN glass, handed over
// from the island's glass by the same geometry source (never a blind fade that
// lets the substrate vanish while the island recedes); `capsuleStyle` lets the
// active-search highlight ride the same element once the circle owns the row.
// Separation IS the tab island's shape progress, so both motions stay frame
// synced without a second clock.
export const useSearchSeparation = ({
  contentWidth,
  expandedIslandWidth,
  expandedSearchWidth,
  expandedTabWidth,
  oneLineProgress,
  routeCount,
  screenWidth,
  separation,
  tabBarHeight,
}: SearchSeparationInput) => {
  const buttonStyle = useAnimatedStyle(() => {
    const geometry = getSearchButtonGeometry({
      contentWidth: contentWidth.value,
      expandedIslandWidth: expandedIslandWidth.value,
      expandedSearchWidth: expandedSearchWidth.value,
      expandedTabWidth: expandedTabWidth.value,
      oneLineProgress: oneLineProgress.value,
      routeCount,
      screenWidth: screenWidth.value,
      separation: separation.value,
      tabBarHeight: tabBarHeight.value,
    })

    // `right` (not the live-window `left`) drives the native host, which sits
    // inside the same natively centred column as the islands row.
    return {
      bottom: geometry.bottom,
      height: geometry.height,
      right: geometry.right,
      width: geometry.width,
    }
  })
  const glassStyle = useAnimatedStyle(() => {
    const geometry = getSearchButtonGeometry({
      contentWidth: contentWidth.value,
      expandedIslandWidth: expandedIslandWidth.value,
      expandedSearchWidth: expandedSearchWidth.value,
      expandedTabWidth: expandedTabWidth.value,
      oneLineProgress: oneLineProgress.value,
      routeCount,
      screenWidth: screenWidth.value,
      separation: separation.value,
      tabBarHeight: tabBarHeight.value,
    })

    return { opacity: geometry.glassOpacity }
  })
  const capsuleStyle = useAnimatedStyle(() => ({ opacity: clampProgress(separation.value) }))

  return { buttonStyle, capsuleStyle, glassStyle }
}
