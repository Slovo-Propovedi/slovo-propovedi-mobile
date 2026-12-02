import { StyleSheet, View } from 'react-native'
import Animated, { type SharedValue, useAnimatedStyle } from 'react-native-reanimated'
import { SLIDER_REST_INSET } from 'shared/ui'
import { PLAYLIST_CONTENT_GAP, SEARCH_PILL_HEIGHT } from '../lib/searchPillStretch'
import { PlaylistSearchPill } from './PlaylistSearchPill'

/**
 * In-flow host of the search pill at the very top of the scrolling content
 * (inside the list header, above the hero). The host is binary: either exactly
 * zero height and absent from assistive tech, or the full `header + gap + pill`
 * height with the field already in its final position below the islands. The
 * field stays mounted inside a clip that is exactly 0 or exactly the pill
 * height — it never unrolls; it appears in one React commit once the shared
 * reveal decision flips.
 *
 * A non-empty query pins the host by compensating the list's own scroll offset,
 * so no `stickyHeaderIndices` fights the animated list wrapper.
 * @param root0 - Component props.
 * @param root0.headerHeight - Native header height the field must clear.
 * @param root0.isPinned - Whether a non-empty query keeps the pill on screen.
 * @param root0.isVisible - Whether the pill is fully revealed and interactive.
 * @param root0.scrollY - List scroll offset used to compensate the pinned pill.
 */
export const PlaylistSearchItem = ({
  headerHeight,
  isPinned,
  isVisible,
  scrollY,
}: {
  headerHeight: number
  isPinned: boolean
  isVisible: boolean
  scrollY: SharedValue<number>
}) => {
  const pinnedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: isPinned ? Math.max(scrollY.value, 0) : 0 }],
  }))
  const fullHeight = headerHeight + PLAYLIST_CONTENT_GAP + SEARCH_PILL_HEIGHT

  return (
    <Animated.View
      aria-hidden={!isVisible}
      pointerEvents={isVisible ? 'box-none' : 'none'}
      style={[styles.item, { height: isVisible ? fullHeight : 0 }, pinnedStyle]}
    >
      <View
        pointerEvents={isVisible ? 'auto' : 'none'}
        style={[
          styles.clip,
          {
            height: isVisible ? SEARCH_PILL_HEIGHT : 0,
            top: headerHeight + PLAYLIST_CONTENT_GAP,
          },
        ]}
      >
        <PlaylistSearchPill isVisible={isVisible} />
      </View>
    </Animated.View>
  )
}

const styles = StyleSheet.create({
  // The field is pinned to the header line: its top edge always sits below the
  // islands, and the full height is present only while the pill is revealed.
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
