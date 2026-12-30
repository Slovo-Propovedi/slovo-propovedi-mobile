import { type LayoutChangeEvent, View, type ViewStyle } from 'react-native'
import Animated, {
  type AnimatedStyle,
  type SharedValue,
  useAnimatedStyle,
  useReducedMotion,
} from 'react-native-reanimated'
import { markListFocusExcluded } from 'shared/lib/list-navigation'
import { useTheme } from 'shared/ui/theme'
import { getBandCopyShift } from '../../lib/getBandCopyShift'
import { getQueueFlightOffset } from '../../lib/queueFlightOffset'
import {
  getWideQueuePanelTranslateX,
  getWideQueuePanelWidth,
} from '../../lib/wideFullscreenPlayerLayout'
import { queuePagerPageHeightSv, queuePagerProgressSv } from '../../model/queuePagerState'
import { usePlayerWindowSize } from '../../model/usePlayerWindowSize'
import { PlayerBackdropSurface } from '../ExpandablePlayer/PlayerBackdropSurface'
import { playlistInlineStyles, playlistInlineViewportOffset } from './PlaylistInlineView.styles'

// Pin the band above the scrolling rows explicitly: the native sticky wrapper
// alone paints by document order, where a later row could draw over the band.
// Same zIndex ScrollViewStickyHeader puts on its native sticky wrapper.
const BAND_CELL_STYLE: ViewStyle = { zIndex: 10 }

/**
 * Shared pinned band of the fullscreen queue pages: an opaque copy of the
 * player backdrop clipped to the band window so scrolling rows hard-clip under
 * it while the band reads transparent. The copy is a full-window frame shifted
 * onto the window at every scroll offset (`getBandCopyShift`), so the band
 * cannot paint a misaligned surface slab on a stale scroll frame.
 * @param root0 - Band props.
 * @param root0.blurhash - Resolved artwork BlurHash of the current track.
 * @param root0.children - Band header content.
 * @param root0.enterStyle - Queue morph enter pose shared with the header.
 * @param root0.insets - Safe-area insets of the player surface.
 * @param root0.insets.left - Left safe-area inset.
 * @param root0.insets.right - Right safe-area inset.
 * @param root0.insets.top - Top safe-area inset.
 * @param root0.isWide - Whether the wide queue panel layout applies.
 * @param root0.morphProgress - Queue morph progress (0 = cover, 1 = list), compensating the enter offset.
 * @param root0.onLayout - Reports the band cell height for the TV viewport trim.
 * @param root0.pagerPage - Which pager page's column travel the band rides.
 * @param root0.pinOffset - Content Y at which the band pins.
 * @param root0.scrollY - Live list offset keeping the copy frame on the window;
 *   omit for a band that is a fixed sibling above its list (no shift needed).
 */
export const PlayerStickyBand = ({
  blurhash,
  children,
  enterStyle,
  insets,
  isWide = false,
  morphProgress,
  onLayout,
  pagerPage = 'queue',
  pinOffset,
  scrollY,
}: {
  blurhash?: null | string
  children: React.ReactNode
  enterStyle?: AnimatedStyle<ViewStyle>
  insets: { left: number; right: number; top: number }
  isWide?: boolean
  morphProgress?: SharedValue<number>
  onLayout?: (event: LayoutChangeEvent) => void
  pagerPage?: 'history' | 'queue'
  pinOffset: number
  scrollY?: SharedValue<number>
}) => {
  const { currentTheme } = useTheme()
  const { height, width } = usePlayerWindowSize()
  const reducedMotion = useReducedMotion()
  const viewport = playlistInlineViewportOffset(insets, isWide)
  const panelWidth = getWideQueuePanelWidth(width)
  const copyStyle = useAnimatedStyle(() => {
    const slide = morphProgress?.value ?? 1
    const offset = getQueueFlightOffset({
      morphQ: slide,
      pageHeight: queuePagerPageHeightSv.value,
      pagerProgress: queuePagerProgressSv.value,
      reducedMotion,
      scrollY: scrollY?.value ?? 0,
      wide: isWide,
    })
    const transform = [{ translateY: getBandCopyShift(offset, pinOffset, pagerPage) }]
    if (!isWide) return { transform }
    // The band cell lives inside the right panel: the copy's window frame
    // subtracts the panel's window origin, live while the panel slides.
    const panelWindowX = width - panelWidth + getWideQueuePanelTranslateX(slide, panelWidth)

    return { left: -(viewport.left + panelWindowX), transform }
  })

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
      {children}
    </Animated.View>
  )
}
