import { StyleSheet } from 'react-native'
import Animated, { type SharedValue, useAnimatedStyle } from 'react-native-reanimated'
import { SLIDER_REST_INSET } from 'shared/ui'
import { INDENTS } from 'shared/ui/theme'
import { SEARCH_PILL_HEIGHT } from '../lib/searchPillStretch'
import { PlaylistSearchPill } from './PlaylistSearchPill'

// Breathing room between the header islands and the revealed field.
const SEARCH_PILL_TOP_GAP = INDENTS.low

/**
 * In-flow host of the search pill at the very top of the scrolling content
 * (inside the list header, above the hero). The host is a spacer that grows with
 * the exposed height; a clip pinned at `header + gap` (below the islands) grows
 * with the same exposed height, so the field unrolls downward from under the
 * islands and can never flash at the status bar mid-pull.
 *
 * The collapsed host has zero height, intercepts no touches and is absent from
 * assistive tech. A non-empty query pins the host by compensating the list's own
 * scroll offset, so no `stickyHeaderIndices` fights the animated list wrapper.
 * @param root0 - Component props.
 * @param root0.exposed - Exposed pill height in dp driven by the pull/scroll.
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
  const clipStyle = useAnimatedStyle(() => ({ height: exposed.value }))

  return (
    <Animated.View
      aria-hidden={!isVisible}
      style={[styles.item, itemStyle]}
      pointerEvents={isVisible ? 'box-none' : 'none'}
    >
      <Animated.View
        pointerEvents={isVisible ? 'auto' : 'none'}
        style={[styles.clip, clipStyle, { top: headerHeight + SEARCH_PILL_TOP_GAP }]}
      >
        <PlaylistSearchPill isVisible={isVisible} />
      </Animated.View>
    </Animated.View>
  )
}

const styles = StyleSheet.create({
  // The clip starts at the header line and grows with the exposed height: the
  // field's top is anchored below the islands at every exposure, and the part
  // above the clip boundary is cut instead of showing at the status bar.
  clip: {
    left: 0,
    overflow: 'hidden',
    position: 'absolute',
    right: 0,
  },
  item: {
    marginHorizontal: SLIDER_REST_INSET,
    zIndex: 2,
  },
})
