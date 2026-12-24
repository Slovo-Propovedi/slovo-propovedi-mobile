import { type LayoutChangeEvent, useWindowDimensions, View, type ViewStyle } from 'react-native'
import Animated, {
  type AnimatedStyle,
  type SharedValue,
  useAnimatedStyle,
} from 'react-native-reanimated'
import { type PlaylistData } from 'entities/playlist'
import { markListFocusExcluded } from 'shared/lib/list-navigation'
import { useTheme } from 'shared/ui/theme'
import { getBandCopyShift } from '../../lib/getBandCopyShift'
import { PlayerBackdropSurface } from '../ExpandablePlayer/PlayerBackdropSurface'
import { PlaylistInlineHeader } from './PlaylistInlineHeader'
import {
  PLAYLIST_INLINE_COVER_BLOCK_HEIGHT,
  playlistInlineStyles,
  playlistInlineViewportOffset,
} from './PlaylistInlineView.styles'

// Pin the band above the scrolling rows explicitly: the native sticky wrapper
// alone paints by document order, where a later row could draw over the band.
// Same zIndex ScrollViewStickyHeader puts on its native sticky wrapper.
const BAND_CELL_STYLE: ViewStyle = { zIndex: 10 }

/**
 * Pinned playlist header cell of the inline queue.
 *
 * Queue rows must hard-clip under the header (like the cover block under the
 * top edge), so the band cannot be transparent — yet it must not read as a
 * rectangle either. The cell therefore hosts an opaque copy of the player
 * backdrop: a full-window frame, shifted by the queue viewport's offset in the
 * window, clipped to the band and kept on the window at every list offset by a
 * worklet translateY (`getBandCopyShift`). When the cell pins, its origin sits
 * exactly on the queue viewport, so the shift is 0 and the static copy frame
 * coincides with the real window-sized backdrop; in flow the shift cancels the
 * cell's `pin - scrollY` drop (and the pull-down overscroll) so the frame
 * still coincides. The real top gradient ends at the queue viewport top, so
 * the region under the band is gradient-free artwork plus scrim and the copy
 * carries exactly `PlayerBackdropSurface` — pixel-identical at the pin and
 * only a blurred-image shift on a stale scroll frame. It reads as transparent
 * while occluding the rows.
 *
 * Only the copy carries a positional worklet: rows stay React-committed (a
 * second scroll offset on visible row content double-applies and flickers).
 * The copy's transform exists to keep alignment; its worst-case artifact is a
 * sub-frame shift of gradient-free blurred artwork, while a misaligned or
 * alpha-gated copy could paint a solid surface slab on a stale scroll frame.
 * @param root0 - Band props.
 * @param root0.blurhash - Resolved artwork BlurHash of the current track.
 * @param root0.enterStyle - Queue morph enter pose shared with the header.
 * @param root0.insets - Safe-area insets of the player surface.
 * @param root0.insets.left - Left safe-area inset.
 * @param root0.insets.right - Right safe-area inset.
 * @param root0.insets.top - Top safe-area inset.
 * @param root0.onLayout - Reports the band cell height for the TV viewport trim.
 * @param root0.playlist - Queue supplying the continuation subtitle.
 * @param root0.scrollY - Live list offset keeping the copy frame on the window.
 */
export const PlaylistInlineStickyBand = ({
  blurhash,
  enterStyle,
  insets,
  onLayout,
  playlist,
  scrollY,
}: {
  blurhash?: null | string
  enterStyle?: AnimatedStyle<ViewStyle>
  insets: { left: number; right: number; top: number }
  onLayout?: (event: LayoutChangeEvent) => void
  playlist: PlaylistData
  scrollY: SharedValue<number>
}) => {
  const { currentTheme } = useTheme()
  const { height, width } = useWindowDimensions()
  const viewport = playlistInlineViewportOffset(insets)
  const copyStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: getBandCopyShift(scrollY.value, PLAYLIST_INLINE_COVER_BLOCK_HEIGHT) },
    ],
  }))

  return (
    <Animated.View
      onLayout={onLayout}
      ref={markListFocusExcluded}
      style={[BAND_CELL_STYLE, enterStyle]}
    >
      <View pointerEvents='none' style={playlistInlineStyles.bandMask}>
        <Animated.View
          style={[
            playlistInlineStyles.bandCopy,
            { height, left: -viewport.left, top: -viewport.top, width },
            copyStyle,
          ]}
        >
          <PlayerBackdropSurface blurhash={blurhash} fallbackColor={currentTheme.surface} />
        </Animated.View>
      </View>
      <PlaylistInlineHeader playlist={playlist} />
    </Animated.View>
  )
}
