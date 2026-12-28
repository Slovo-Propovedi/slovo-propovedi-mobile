import { type SharedValue, useAnimatedStyle, useReducedMotion } from 'react-native-reanimated'
import { useBarBottomPadding } from 'shared/ui/layout'
import { INDENTS, MIN_TOUCH_TARGET } from 'shared/ui/theme'
import { getQueueClipWindow } from '../../lib/queueClipWindow'
import { getQueueFlightOffset } from '../../lib/queueFlightOffset'
import { getFullscreenFavoritesRect, getQueueCompactSlots } from '../../lib/queueMorphGeometry'
import { useExpandFlightGeometry } from '../../model/expandFlightContext'
import { playlistScrollYSv } from '../../model/playlistScrollY'
import { queuePagerPageHeightSv, queuePagerProgressSv } from '../../model/queuePagerState'
import { usePlayerViewport } from '../../model/usePlayerViewport'
import { headerControlTop } from '../FullscreenContent/expandedControlsStyles'
import { getExpandFavoritesPose } from './expandFavoritesPose'
import { useExpandFlightDerived } from './expandFlightDerivedContext'
import { getExpandTitleFlightFromChannels } from './getExpandTitleFlightFromChannels'
import { useQueueClipWindowStyle } from './useQueueClipWindowStyle'

/**
 * Animated pose and frame of the persistent favorites cluster: it emerges
 * from behind the fullscreen title during the expand flight, then flies from
 * the fullscreen TrackInfoRow slot into the compact queue row favorites slot
 * over the artwork window, following the queue scroll and pager column and
 * clipping under the panel edge. The queue term is blended in local space and
 * attenuated by the expand progress, so an overlapping player collapse lands
 * on the pill cleanly. Never unmounts across the queue morph.
 * @param input - Favorites style input.
 * @param input.isQueueSurface - Whether the queue surface owns the clip window.
 * @param input.morphProgress - Queue morph progress (0 = cover, 1 = list).
 * @param input.progress - Expand/collapse progress (0 = mini pill, 1 = fullscreen).
 */
export const usePersistentFavoritesStyle = ({
  isQueueSurface,
  morphProgress,
  progress,
}: {
  isQueueSurface: boolean
  morphProgress: SharedValue<number>
  progress: SharedValue<number>
}) => {
  const { fontScale, height: windowHeight, insets, width: windowWidth } = usePlayerViewport()
  const bottomPadding = useBarBottomPadding()
  const reducedMotion = useReducedMotion()
  const channels = useExpandFlightGeometry()
  const derivedFlight = useExpandFlightDerived()
  const fullRect = getFullscreenFavoritesRect({
    fontScale,
    fullScreenHeight: windowHeight,
    insetsLeft: insets.left,
    insetsRight: insets.right,
    insetsTop: insets.top,
    screenWidth: windowWidth,
    wideBottomInset: bottomPadding,
  })
  const clipTop = headerControlTop(insets.top) + MIN_TOUCH_TARGET + INDENTS.low

  const clipWindowStyle = useQueueClipWindowStyle(isQueueSurface, clipTop, morphProgress, progress)
  const poseStyle = useAnimatedStyle(() => {
    const p = progress.value
    const titleFlight = derivedFlight?.value.title ?? getExpandTitleFlightFromChannels(channels)
    const expandPose = getExpandFavoritesPose(p, titleFlight, channels, reducedMotion)
    const opacity = p <= 0 ? 0 : expandPose.opacity
    const q = morphProgress.value
    const clip = getQueueClipWindow({
      clipTop,
      expandProgress: p,
      fullScreenHeight: channels.fullScreenHeightShared.value,
      isQueueSurface,
      morphProgress: q,
      pageHeight: queuePagerPageHeightSv.value,
    })
    const queueFlight = getQueueFlightOffset({
      expandP: p,
      morphQ: q,
      pageHeight: queuePagerPageHeightSv.value,
      pagerProgress: queuePagerProgressSv.value,
      reducedMotion,
      scrollY: playlistScrollYSv.value,
    })
    if (q <= 0 || p <= 0 || queueFlight.weight <= 0)
      return {
        opacity,
        transform: [{ translateX: expandPose.translateX }, { translateY: clip.layerOffsetY }],
      }

    const channelsFullRect = getFullscreenFavoritesRect({
      fontScale: channels.fontScaleShared.value,
      fullScreenHeight: channels.fullScreenHeightShared.value,
      insetsLeft: channels.leftInsetShared.value,
      insetsRight: channels.rightInsetShared.value,
      insetsTop: channels.topInsetShared.value,
      screenWidth: channels.screenWidthShared.value,
      wideBottomInset: channels.wideBottomInsetShared.value,
    })
    const compact = getQueueCompactSlots(channels).favorites
    const weight = queueFlight.weight
    const offsetY = queueFlight.contentY
    const restTranslateX = compact.left - channelsFullRect.left
    const restTranslateY = compact.top - channelsFullRect.top

    return {
      opacity,
      transform: [
        {
          translateX: expandPose.translateX + (restTranslateX - expandPose.translateX) * weight,
        },
        { translateY: restTranslateY * weight + offsetY + clip.layerOffsetY },
      ],
    }
  })

  return {
    clipTop,
    clipWindowStyle,
    frame: {
      height: fullRect.height,
      left: fullRect.left,
      top: fullRect.top,
      width: fullRect.width,
    },
    poseStyle,
  }
}
