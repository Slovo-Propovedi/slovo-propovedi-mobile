import { useAtom } from '@reatom/npm-react'
import { Gesture } from 'react-native-gesture-handler'
import { type SharedValue, useSharedValue } from 'react-native-reanimated'
import { scheduleOnRN } from 'react-native-worklets'
import {
  getPagerDragProgress,
  getPagerGestureDecision,
  getPagerPullDecision,
  type QueuePagerPage,
} from './queuePager'
import { springBackQueuePager, switchQueuePager } from './queuePagerControls'
import { queuePagerPageAtom, queuePagerProgressSv } from './queuePagerState'

interface UseQueuePagerGestureParams {
  enabled?: boolean
  historyScrollY: SharedValue<number>
  pageHeight: SharedValue<number>
  queueScrollY: SharedValue<number>
}

/**
 * Vertical two-page pager pan of the fullscreen queue surface. Downward pull
 * at the top of the active page follows the finger; release past the threshold
 * switches the page with a fast ease-out, otherwise springs back. Upward
 * drags and drags on a scrolled list fail so the native list owns them.
 * @param params - Scroll channels of both pages and the measured page height.
 * @param params.enabled - Whether the phone/queue pager can take gestures.
 * @param params.historyScrollY - Live offset of the history page list.
 * @param params.pageHeight - Measured height of one pager page.
 * @param params.queueScrollY - Live offset of the queue page list.
 */
export const useQueuePagerGesture = ({
  enabled = true,
  historyScrollY,
  pageHeight,
  queueScrollY,
}: UseQueuePagerGestureParams) => {
  const [, setPage] = useAtom(queuePagerPageAtom)
  const startTouchY = useSharedValue(0)
  const startPage = useSharedValue<QueuePagerPage>('queue')
  const hasStarted = useSharedValue(false)

  return Gesture.Pan()
    .enabled(enabled)
    .manualActivation(true)
    .onBegin(event => {
      'worklet'
      startTouchY.value = event.y
      startPage.value = queuePagerProgressSv.value < 0.5 ? 'queue' : 'history'
    })
    .onTouchesMove((event, stateManager) => {
      'worklet'
      const touch = event.allTouches[0]
      if (!touch) return
      const page = startPage.value
      const scrollY = page === 'queue' ? queueScrollY.value : historyScrollY.value
      const decision = getPagerGestureDecision({
        scrollY,
        translationY: touch.y - startTouchY.value,
      })

      if (decision === 'activate') stateManager.activate()
      else if (decision === 'fail') stateManager.fail()
    })
    .onStart(() => {
      'worklet'
      hasStarted.value = true
    })
    .onUpdate(event => {
      'worklet'
      const page = startPage.value
      // eslint-disable-next-line react-hooks/immutability -- Reanimated shared value: intentional pager write in gesture worklet
      queuePagerProgressSv.value = getPagerDragProgress({
        page,
        pageHeight: pageHeight.value,
        translationY: event.translationY,
      })
    })
    .onEnd(event => {
      'worklet'
      hasStarted.value = false
      const page = startPage.value
      const decision = getPagerPullDecision({
        translationY: event.translationY,
        velocityY: event.velocityY,
      })

      if (decision === 'switch') {
        switchQueuePager(queuePagerProgressSv, page)
        const next: QueuePagerPage = page === 'queue' ? 'history' : 'queue'
        scheduleOnRN(setPage, next)
        return
      }

      springBackQueuePager(queuePagerProgressSv, page)
    })
    .onFinalize((_event, success) => {
      'worklet'
      if (success || !hasStarted.value) return
      hasStarted.value = false
      springBackQueuePager(queuePagerProgressSv, startPage.value)
    })
}
