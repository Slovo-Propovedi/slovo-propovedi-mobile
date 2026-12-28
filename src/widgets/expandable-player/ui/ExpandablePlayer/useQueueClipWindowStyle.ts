import { useAnimatedStyle } from 'react-native-reanimated'
import { useExpandFlightGeometry } from '../../model/expandFlightContext'
import { queuePagerPageHeightSv } from '../../model/queuePagerState'

/**
 * Clip window of the persistent queue layers: full container when the queue
 * surface is inactive, and the queue viewport band (top clip edge → queue
 * viewport bottom = clipTop + measured pager page height) while it is active.
 * One definition for cover, title and favorites so the queue page bottom and
 * the persistent layers share the same viewport clip.
 * @param isQueueSurface - Whether the queue surface owns the clip window.
 * @param clipTop - Panel clip edge in container-local dp.
 */
export const useQueueClipWindowStyle = (isQueueSurface: boolean, clipTop: number) => {
  const channels = useExpandFlightGeometry()

  return useAnimatedStyle(() => {
    if (!isQueueSurface) return { bottom: 0, top: 0 }

    return {
      bottom: channels.fullScreenHeightShared.value - clipTop - queuePagerPageHeightSv.value,
      top: clipTop,
    }
  })
}
