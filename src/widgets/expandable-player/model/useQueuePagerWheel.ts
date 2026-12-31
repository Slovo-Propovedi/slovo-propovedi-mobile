import { useCtx } from '@reatom/npm-react'
import { useEffect } from 'react'
import { Platform } from 'react-native'
import { type SharedValue } from 'react-native-reanimated'
import { animateQueuePagerTo } from './queuePagerControls'
import { queuePagerPageAtom, queuePagerProgressSv } from './queuePagerState'
import { accumulateQueueWheelPull } from './queuePagerWheel'

interface UseQueuePagerWheelParams {
  enabled?: boolean
  historyScrollY: SharedValue<number>
  node: unknown
  queueScrollY: SharedValue<number>
}

interface WheelHost {
  addEventListener: (
    type: 'wheel',
    listener: (event: WheelEvent) => void,
    options?: { passive: boolean },
  ) => void
  removeEventListener: (type: 'wheel', listener: (event: WheelEvent) => void) => void
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null

const isWheelHost = (value: unknown): value is WheelHost => {
  if (!isRecord(value)) return false

  return (
    typeof value.addEventListener === 'function' && typeof value.removeEventListener === 'function'
  )
}

/**
 * Web-only mouse-wheel page switch: wheel travel in the active page's reveal
 * direction at its scroll anchor accumulates past the same pull threshold and
 * switches the page, mirroring the touch pull gesture. Travel the active list
 * can scroll keeps the event for the native list scroll. Native and non-DOM
 * nodes are no-ops.
 * @param params - Measured scroll channels and the clip host node.
 * @param params.enabled - Whether the wheel may switch pages.
 * @param params.historyScrollY - Live offset of the history page list.
 * @param params.node - DOM node of the pager clip area (ref current).
 * @param params.queueScrollY - Live offset of the queue page list.
 */
export const useQueuePagerWheel = ({
  enabled = true,
  historyScrollY,
  node,
  queueScrollY,
}: UseQueuePagerWheelParams): void => {
  const ctx = useCtx()

  useEffect(() => {
    if (!enabled || Platform.OS !== 'web' || !isWheelHost(node)) return

    let accumulated = 0
    const handleWheel = (event: WheelEvent) => {
      const page = ctx.get(queuePagerPageAtom)
      const scrollY = page === 'queue' ? queueScrollY.value : historyScrollY.value
      const result = accumulateQueueWheelPull(
        accumulated,
        event.deltaY,
        page,
        scrollY,
        event.deltaMode,
      )
      accumulated = result.accumulated
      if (!result.captured) return

      event.preventDefault()
      if (!result.switched) return

      const target = page === 'queue' ? 'history' : 'queue'
      queuePagerPageAtom(ctx, target)
      animateQueuePagerTo(queuePagerProgressSv, target, true)
    }

    node.addEventListener('wheel', handleWheel, { passive: false })
    return () => node.removeEventListener('wheel', handleWheel)
  }, [ctx, enabled, historyScrollY, node, queueScrollY])
}
