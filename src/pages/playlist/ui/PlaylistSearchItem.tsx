import { StyleSheet } from 'react-native'
import Animated, { type SharedValue, useAnimatedStyle } from 'react-native-reanimated'
import { SLIDER_REST_INSET } from 'shared/ui'
import { INDENTS } from 'shared/ui/theme'
import { SEARCH_PILL_HEIGHT } from '../lib/searchPillStretch'
import { PlaylistSearchPill } from './PlaylistSearchPill'

// Breathing room between the header islands and the revealed field. It grows in
// with the taffy pull, so the collapsed item keeps a zero footprint.
const SEARCH_PILL_TOP_GAP = INDENTS.low
// The item's box grows to the pill plus the top gap; the ratio maps the exposed
// pill height onto that box.
const ITEM_GROWTH = (SEARCH_PILL_HEIGHT + SEARCH_PILL_TOP_GAP) / SEARCH_PILL_HEIGHT
const GAP_RATIO = SEARCH_PILL_TOP_GAP / SEARCH_PILL_HEIGHT

/**
 * In-flow search pill at the very top of the scrolling content (inside the
 * list header, above the hero). Collapsed to zero height at rest, it is
 * stretched out of the content's top edge by the overscroll worklet and pinned
 * over the content while a query is active: pinning compensates the list's own
 * scroll offset, so the field stays at the viewport top without
 * `stickyHeaderIndices` fighting the animated list wrapper.
 *
 * The host clips the retracted field, so a fully hidden pill takes no space,
 * intercepts no touches and is absent from assistive tech.
 * @param root0 - Component props.
 * @param root0.exposed - Exposed pill height in dp driven by the scroll worklet.
 * @param root0.isPinned - Whether a non-empty query keeps the pill on screen.
 * @param root0.isVisible - Whether the pill is fully revealed and interactive.
 * @param root0.scrollY - List scroll offset used to compensate the pinned pill.
 */
export const PlaylistSearchItem = ({
  exposed,
  isPinned,
  isVisible,
  scrollY,
}: {
  exposed: SharedValue<number>
  isPinned: boolean
  isVisible: boolean
  scrollY: SharedValue<number>
}) => {
  const itemStyle = useAnimatedStyle(() => ({
    height: exposed.value * ITEM_GROWTH,
    paddingTop: exposed.value * GAP_RATIO,
    transform: [{ translateY: isPinned ? Math.max(scrollY.value, 0) : 0 }],
  }))

  return (
    <Animated.View
      aria-hidden={!isVisible}
      style={[styles.item, itemStyle]}
      pointerEvents={isVisible ? 'auto' : 'none'}
    >
      <PlaylistSearchPill isVisible={isVisible} />
    </Animated.View>
  )
}

const styles = StyleSheet.create({
  item: {
    marginHorizontal: SLIDER_REST_INSET,
    overflow: 'hidden',
    zIndex: 2,
  },
})
