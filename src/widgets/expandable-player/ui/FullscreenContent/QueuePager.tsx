import { useAtom, useCtx } from '@reatom/npm-react'
import { useCallback, useLayoutEffect, useRef, useState } from 'react'
import { View, type ViewInstance } from 'react-native'
import { GestureDetector } from 'react-native-gesture-handler'
import Animated, {
  type SharedValue,
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated'
import { requestQueuePagerBandFocus } from '../../model/playerFocusRequest'
import { getQueuePagerTranslateYPercent } from '../../model/queuePager'
import { animateQueuePagerTo } from '../../model/queuePagerControls'
import { queuePagerPageAtom, queuePagerProgressSv } from '../../model/queuePagerState'
import { usePlayerWindowSize } from '../../model/usePlayerWindowSize'
import { useQueueListCascade } from '../../model/useQueueListCascade'
import { useQueuePagerGesture } from '../../model/useQueuePagerGesture'
import { useQueuePagerWheel } from '../../model/useQueuePagerWheel'
import { PlaylistHistoryView } from './PlaylistHistoryView'
import { playlistInlineStyles } from './PlaylistInlineView.styles'
import { useHistoryPrewarm } from './useHistoryPrewarm'
import { useQueuePagerPageHeight } from './useQueuePagerPageHeight'

/**
 * Two-page vertical pager of the queue surface: history above, queue below,
 * one animated column offset; progress bar and transport below stay fixed.
 * @param root0 - Pager props.
 * @param root0.audioId - Current sermon id excluded from the history page.
 * @param root0.blurhash - Resolved artwork BlurHash for the bands.
 * @param root0.children - Queue page content or a render function receiving the cascade mode.
 * @param root0.insets - Safe-area insets of the player surface.
 * @param root0.insets.left - Left safe-area inset.
 * @param root0.insets.right - Right safe-area inset.
 * @param root0.insets.top - Top safe-area inset.
 * @param root0.isMorphing - Whether the cover/queue morph is in flight.
 * @param root0.isOpen - Whether the queue is actually open (pre-mount stays cold).
 * @param root0.isWide - Whether the wide panel layout applies to the history band.
 * @param root0.morphProgress - Queue morph progress forwarded to the history band.
 * @param root0.queueScrollY - Live offset of the queue page list.
 */
export const QueuePager = ({
  audioId,
  blurhash,
  children,
  insets,
  isMorphing = false,
  isOpen = true,
  isWide = false,
  morphProgress,
  queueScrollY,
}: {
  audioId?: string
  blurhash?: null | string
  children: ((isCascadeOpen: boolean) => React.ReactNode) | React.ReactNode
  insets: { left: number; right: number; top: number }
  isMorphing?: boolean
  isOpen?: boolean
  isWide?: boolean
  morphProgress?: SharedValue<number>
  queueScrollY: SharedValue<number>
}) => {
  const ctx = useCtx()
  const [pagerPage, setPage] = useAtom(queuePagerPageAtom)
  const isHistoryReady = useHistoryPrewarm(isMorphing || !isOpen)
  const isCascadeOpen = useQueueListCascade(isMorphing, isOpen)
  const didResetRef = useRef(false)
  // Seed the pager with the window height so the first commit already lays the
  // pages out at a real height. A zero first height keeps the queue page
  // clipped to nothing until the clip's onLayout re-renders mid-morph, which on
  // native pops the list content in only after the animation has started and
  // relayouts the FlatList under the flight. The real clip height replaces the
  // seed on the first layout; both ends stay top-aligned (translate = -height,
  // queue page offset = +height).
  const { height: windowHeight } = usePlayerWindowSize()
  const initialHeight = Math.max(windowHeight, 1)
  const { handleClipLayout, pageHeight, pageHeightSv } = useQueuePagerPageHeight(initialHeight)
  const [clipNode, setClipNode] = useState<unknown>(null)
  const historyScrollY = useSharedValue(0)
  const handleClipRef = useCallback((node: null | ViewInstance) => setClipNode(node), [])
  // Each open starts on the queue page and the cover morph never slides the
  // pager: the pre-paint reset keeps a stale history pose from flashing before
  // the first frame, on mount and whenever the morph starts (a switch animation
  // left over from the Escape cascade must not run during the flight).
  useLayoutEffect(() => {
    if (didResetRef.current && !isMorphing) return
    didResetRef.current = true
    queuePagerProgressSv.value = 0
    if (ctx.get(queuePagerPageAtom) !== 'queue') setPage('queue')
  }, [ctx, isMorphing, setPage])
  const handleBackToQueue = useCallback(() => {
    animateQueuePagerTo(queuePagerProgressSv, 'queue', true)
    setPage('queue')
    requestQueuePagerBandFocus(ctx, 'openHistory')
  }, [ctx, setPage])
  const pagerGesture = useQueuePagerGesture({
    enabled: !isMorphing,
    historyScrollY,
    pageHeight: pageHeightSv,
    queueScrollY,
  })
  useQueuePagerWheel({ enabled: !isMorphing, historyScrollY, node: clipNode, queueScrollY })
  const isHistoryShown = isOpen && !isMorphing && pagerPage === 'history'
  const columnStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: getQueuePagerTranslateYPercent(queuePagerProgressSv.value) }],
  }))

  return (
    <View ref={handleClipRef} onLayout={handleClipLayout} style={playlistInlineStyles.clipArea}>
      <GestureDetector gesture={pagerGesture}>
        <Animated.View style={[columnStyle, { height: pageHeight * 2 }]}>
          <View style={{ height: pageHeight }} aria-hidden={pagerPage !== 'history'}>
            <PlaylistHistoryView
              insets={insets}
              isWide={isWide}
              audioId={audioId}
              blurhash={blurhash}
              isShown={isHistoryShown}
              morphProgress={morphProgress}
              isHistoryReady={isHistoryReady}
              historyScrollY={historyScrollY}
              onBackToQueue={handleBackToQueue}
            />
          </View>
          <View style={{ height: pageHeight }} aria-hidden={pagerPage !== 'queue'}>
            {typeof children === 'function' ? children(isCascadeOpen) : children}
          </View>
        </Animated.View>
      </GestureDetector>
    </View>
  )
}
