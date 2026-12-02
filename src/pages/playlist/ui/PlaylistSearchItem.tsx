import { StyleSheet, View } from 'react-native'
import Animated, { type SharedValue, useAnimatedStyle } from 'react-native-reanimated'
import { SLIDER_REST_INSET } from 'shared/ui'
import { INDENTS } from 'shared/ui/theme'
import { SEARCH_PILL_HEIGHT } from '../lib/searchPillStretch'
import { PlaylistSearchPill } from './PlaylistSearchPill'

// Breathing room between the header islands and the revealed field.
const SEARCH_PILL_TOP_GAP = INDENTS.low

/**
 * In-flow search pill at the very top of the scrolling content (inside the
 * list header, above the hero). The content starts under the transparent native
 * header, so the host's height includes the header offset: the field is pinned
 * to the host's bottom and slides out from under the islands as the host grows.
 * A non-empty query pins it over the content by compensating the list's own
 * scroll offset, so no `stickyHeaderIndices` fights the animated list wrapper.
 *
 * The host clips the retracted field, so a fully hidden pill takes no space,
 * intercepts no touches and is absent from assistive tech.
 * @param root0 - Component props.
 * @param root0.exposed - Exposed pill height in dp driven by the scroll worklet.
 * @param root0.headerHeight - Native header height the field must clear.
 * @param root0.isPinned - Whether a non-empty query keeps the pill on screen.
 * @param root0.isVisible - Whether the pill is fully revealed and interactive.
 * @param root0.scrollY - List scroll offset used to compensate the pinned pill.
 */
export const PlaylistSearchItem = ({
  exposed,
  headerHeight,
  isPinned,
  isVisible,
  scrollY,
}: {
  exposed: SharedValue<number>
  headerHeight: number
  isPinned: boolean
  isVisible: boolean
  scrollY: SharedValue<number>
}) => {
  // Full reveal: header + gap + pill. Mapping the 0..pill progress onto this
  // total keeps a fully collapsed host at exactly 0.
  const growth = (headerHeight + SEARCH_PILL_TOP_GAP + SEARCH_PILL_HEIGHT) / SEARCH_PILL_HEIGHT
  const itemStyle = useAnimatedStyle(() => ({
    height: exposed.value * growth,
    transform: [{ translateY: isPinned ? Math.max(scrollY.value, 0) : 0 }],
  }))

  return (
    <Animated.View
      aria-hidden={!isVisible}
      style={[styles.item, itemStyle]}
      pointerEvents={isVisible ? 'box-none' : 'none'}
    >
      <View style={styles.field}>
        <PlaylistSearchPill isVisible={isVisible} />
      </View>
    </Animated.View>
  )
}

const styles = StyleSheet.create({
  // Anchored to the host's bottom: the field slides out from under the header
  // and the empty space above it is clipped while the host grows.
  field: {
    bottom: 0,
    left: 0,
    position: 'absolute',
    right: 0,
  },
  item: {
    marginHorizontal: SLIDER_REST_INSET,
    overflow: 'hidden',
    zIndex: 2,
  },
})
