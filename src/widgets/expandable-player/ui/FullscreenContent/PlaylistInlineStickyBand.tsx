import { type LayoutChangeEvent, useWindowDimensions, View, type ViewStyle } from 'react-native'
import Animated, {
  type AnimatedStyle,
  type SharedValue,
  useAnimatedStyle,
} from 'react-native-reanimated'
import { type PlaylistData } from 'entities/playlist'
import { markListFocusExcluded } from 'shared/lib/list-navigation'
import { useTheme } from 'shared/ui/theme'
import { getBandBackdropOpacity } from '../../lib/getBandBackdropOpacity'
import { type PlaylistMenuSlot } from '../../model/PlaylistMenuSlot'
import { PlayerBackdropSurface } from '../ExpandablePlayer/PlayerBackdropSurface'
import { PlayerTopGradient } from './PlayerTopGradient'
import { PlaylistInlineHeader } from './PlaylistInlineHeader'
import {
  PLAYLIST_INLINE_BAND_RAMP,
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
 * window and clipped to the band. When the cell pins, its origin sits exactly
 * on the queue viewport, so the shifted copy's frame coincides with the real
 * window-sized backdrop and its visible slice is pixel-identical to the
 * backdrop behind the band — it reads as transparent while occluding the rows.
 *
 * The copy's alpha comes from the live list offset: 0 while the header is in
 * flow (the copy is out of place then), ramping to 1 exactly at the pin, the
 * first moment a row can reach the band. Only opacity is animated — positions
 * stay React-committed (the flicker cure).
 * @param root0 - Band props.
 * @param root0.blurhash - Resolved artwork BlurHash of the current track.
 * @param root0.enterStyle - Queue morph enter pose shared with the header.
 * @param root0.insets - Safe-area insets of the player surface.
 * @param root0.insets.left - Left safe-area inset.
 * @param root0.insets.right - Right safe-area inset.
 * @param root0.insets.top - Top safe-area inset.
 * @param root0.onLayout - Reports the band cell height for the TV viewport trim.
 * @param root0.playlist - Queue supplying the title.
 * @param root0.playlistMenuComponent - Injected header menu.
 * @param root0.scrollY - Live list offset gating the copy's alpha.
 */
export const PlaylistInlineStickyBand = ({
  blurhash,
  enterStyle,
  insets,
  onLayout,
  playlist,
  playlistMenuComponent,
  scrollY,
}: {
  blurhash?: null | string
  enterStyle?: AnimatedStyle<ViewStyle>
  insets: { left: number; right: number; top: number }
  onLayout?: (event: LayoutChangeEvent) => void
  playlist: PlaylistData
  playlistMenuComponent?: PlaylistMenuSlot
  scrollY: SharedValue<number>
}) => {
  const { currentTheme } = useTheme()
  const { height, width } = useWindowDimensions()
  const viewport = playlistInlineViewportOffset(insets)
  const copyStyle = useAnimatedStyle(() => ({
    opacity: getBandBackdropOpacity(
      scrollY.value,
      PLAYLIST_INLINE_COVER_BLOCK_HEIGHT,
      PLAYLIST_INLINE_BAND_RAMP,
    ),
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
          <PlayerTopGradient />
        </Animated.View>
      </View>
      <PlaylistInlineHeader playlist={playlist} playlistMenuComponent={playlistMenuComponent} />
    </Animated.View>
  )
}
