import { StyleSheet } from 'react-native'
import Animated, { type SharedValue, useAnimatedStyle } from 'react-native-reanimated'
import { SLIDER_REST_INSET } from 'shared/ui'
import { getSearchPillOccupiedHeight, getSearchPillTopOffset } from '../lib/searchPillStretch'
import { PlaylistSearchPill } from './PlaylistSearchPill'

/**
 * In-flow host of the search pill at the very top of the scrolling content
 * (inside the list header, above the hero, painting over it via `zIndex`). The
 * host always occupies its full `header + gap + pill` height but cancels it
 * with an equal negative bottom margin, so the cover never shifts — the pill
 * contributes zero net flow height in every state. The field sits in a clip
 * anchored below the islands and unrolls downward from a narrow strip to full
 * height as the pull progresses; it is visual-only (no touches, hidden from
 * assistive tech) until the reveal is committed.
 *
 * A non-empty query pins the host by compensating the list's own scroll offset,
 * so no `stickyHeaderIndices` fights the animated list wrapper.
 * @param root0 - Component props.
 * @param root0.headerHeight - Native header height the field must clear.
 * @param root0.isPinned - Whether a non-empty query keeps the pill on screen.
 * @param root0.isVisible - Whether the pill is fully revealed and interactive.
 * @param root0.scrollY - List scroll offset used to compensate the pinned pill.
 * @param root0.unrollHeight - Visible clip height while the field unrolls.
 */
export const PlaylistSearchItem = ({
  headerHeight,
  isPinned,
  isVisible,
  scrollY,
  unrollHeight,
}: {
  headerHeight: number
  isPinned: boolean
  isVisible: boolean
  scrollY: SharedValue<number>
  unrollHeight: SharedValue<number>
}) => {
  const pinnedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: isPinned ? Math.max(scrollY.value, 0) : 0 }],
  }))
  const clipStyle = useAnimatedStyle(() => ({ height: unrollHeight.value }))
  const fullHeight = getSearchPillOccupiedHeight(headerHeight)

  return (
    <Animated.View
      aria-hidden={!isVisible}
      pointerEvents={isVisible ? 'box-none' : 'none'}
      style={[styles.item, { height: fullHeight, marginBottom: -fullHeight }, pinnedStyle]}
    >
      <Animated.View
        pointerEvents={isVisible ? 'auto' : 'none'}
        style={[styles.clip, clipStyle, { top: getSearchPillTopOffset(headerHeight) }]}
      >
        <PlaylistSearchPill isVisible={isVisible} />
      </Animated.View>
    </Animated.View>
  )
}

const styles = StyleSheet.create({
  // The field is pinned to the header line: its top edge always sits below the
  // islands, and only the animated clip height decides how much is visible.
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
