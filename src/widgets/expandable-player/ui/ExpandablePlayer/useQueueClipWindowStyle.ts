import { type SharedValue, useAnimatedStyle } from 'react-native-reanimated'
import { getQueueClipWindow } from '../../lib/queueClipWindow'
import { useExpandFlightGeometry } from '../../model/expandFlightContext'
import { queuePagerPageHeightSv } from '../../model/queuePagerState'

/**
 * Clip window of the persistent queue layers: full container unless the queue
 * surface owns the clip band at settled rest, then the queue viewport band
 * (top clip edge → queue viewport bottom = clipTop + measured pager page
 * height). On the wide layout the sliding queue panel owns the queue, so the
 * clip never activates. Uses the shared `getQueueClipWindow` the layer poses
 * compensate with, so the wrapper box and the layer offset always come from
 * one source.
 * @param isQueueSurface - Whether the queue surface is mounted in list mode.
 * @param clipTop - Panel clip edge in container-local dp.
 * @param morphProgress - Queue morph progress (0 = cover, 1 = list).
 * @param progress - Expand/collapse progress (0 = mini pill, 1 = fullscreen).
 * @param wide - Whether the wide fullscreen layout applies.
 */
export const useQueueClipWindowStyle = (
  isQueueSurface: boolean,
  clipTop: number,
  morphProgress: SharedValue<number>,
  progress: SharedValue<number>,
  wide = false,
) => {
  const channels = useExpandFlightGeometry()

  return useAnimatedStyle(() => {
    const clip = getQueueClipWindow({
      clipTop,
      expandProgress: progress.value,
      fullScreenHeight: channels.fullScreenHeightShared.value,
      isQueueSurface,
      morphProgress: morphProgress.value,
      pageHeight: queuePagerPageHeightSv.value,
      wide,
    })

    return { bottom: clip.bottom, top: clip.top }
  })
}
