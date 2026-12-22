import { useRef } from 'react'
import { Platform, StyleSheet } from 'react-native'
import Animated, { type SharedValue, useAnimatedStyle } from 'react-native-reanimated'
import { useEscapeKey } from 'shared/lib/escape-key'
import { useNonTouchPlatform } from 'shared/lib/tv'
import { SLIDER_REST_INSET } from 'shared/ui'
import {
  getPillClipHeight,
  getPinnedPillTranslation,
  getSearchPillOccupiedHeight,
  getSearchPillTopOffset,
} from '../lib/searchPillStretch'
import { PlaylistSearchOpenButton } from './PlaylistSearchOpenButton'
import { PlaylistSearchPill } from './PlaylistSearchPill'

/**
 * In-flow host of the search pill at the very top of the scrolling content
 * (inside the list header, above the hero, painting over it via `zIndex`). The
 * host always occupies its full `header + gap + pill` height but cancels it
 * with an equal negative bottom margin, so the cover never shifts — the pill
 * contributes zero net flow height in every state. The pill shape fills an
 * anchored box whose height grows downward from zero to full once the reveal
 * commits; it is visual-only (no touches, hidden from assistive tech) until the
 * reveal is committed.
 *
 * The same anchored slot carries the keyboard/D-pad open-search button while
 * the field is collapsed. It is a header element, not a list row, so the D-pad
 * list gate never binds it, and because the header scrolls with the content it
 * is reachable only while the header is in the viewport.
 *
 * A non-empty query pins the host by compensating the list's own scroll offset,
 * so no `stickyHeaderIndices` fights the animated list wrapper.
 * @param root0 - Component props.
 * @param root0.headerHeight - Native header height the field must clear.
 * @param root0.isPinned - Whether a non-empty query keeps the pill on screen.
 * @param root0.isSearchAvailable - Whether the playlist has sermons to search.
 * @param root0.isVisible - Whether the pill is fully revealed and interactive.
 * @param root0.onCloseSearch - Collapses the field and resets its query
 *   (Escape, hardware Back).
 * @param root0.onOpenSearch - Reveals the field imperatively.
 * @param root0.onSearchFocus - Reports search button focus for page-top scroll.
 * @param root0.revealHeight - Rendered pill height; 0 hidden, animated to full.
 * @param root0.scrollY - List scroll offset used to compensate the pinned pill.
 */
export const PlaylistSearchItem = ({
  headerHeight,
  isPinned,
  isSearchAvailable,
  isVisible,
  onCloseSearch,
  onOpenSearch,
  onSearchFocus,
  revealHeight,
  scrollY,
}: {
  headerHeight: number
  isPinned: boolean
  isSearchAvailable: boolean
  isVisible: boolean
  onCloseSearch: () => void
  onOpenSearch: () => void
  onSearchFocus?: () => void
  revealHeight: SharedValue<number>
  scrollY: SharedValue<number>
}) => {
  const focusOnOpenRef = useRef(false)
  const pinnedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: isPinned ? getPinnedPillTranslation(scrollY.value) : 0 }],
  }))
  const clipStyle = useAnimatedStyle(() => ({ height: getPillClipHeight(revealHeight.value) }))
  const fullHeight = getSearchPillOccupiedHeight(headerHeight)

  // Escape closes the field on web only; the shared stack gives the topmost
  // layer (this one, while the pill is open) the event before the player's.
  useEscapeKey({ enabled: Platform.OS === 'web' && isVisible, onEscape: onCloseSearch })

  const isNonTouch = useNonTouchPlatform()
  const showOpenButton = isSearchAvailable && !isNonTouch

  const handleOpenSearch = () => {
    if (isVisible) return

    // Only a web reveal moves the caret into the field: a remote/touch entry
    // keeps native focus on the pill's own controls.
    focusOnOpenRef.current = Platform.OS === 'web'
    onOpenSearch()
  }

  return (
    <Animated.View
      pointerEvents={isVisible ? 'box-none' : 'none'}
      style={[styles.item, { height: fullHeight, marginBottom: -fullHeight }, pinnedStyle]}
    >
      {showOpenButton && (
        <PlaylistSearchOpenButton
          isVisible={isVisible}
          headerHeight={headerHeight}
          onSearchFocus={onSearchFocus}
          onOpenSearch={handleOpenSearch}
        />
      )}
      <Animated.View
        aria-hidden={!isVisible}
        pointerEvents={isVisible ? 'auto' : 'none'}
        style={[styles.clip, clipStyle, { top: getSearchPillTopOffset(headerHeight) }]}
      >
        <PlaylistSearchPill
          isVisible={isVisible}
          onSearchFocus={onSearchFocus}
          focusOnRevealRef={focusOnOpenRef}
        />
      </Animated.View>
    </Animated.View>
  )
}

const styles = StyleSheet.create({
  // The shape is pinned to the header line: its top edge always sits below the
  // islands, and the animated height grows it downward from there.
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
