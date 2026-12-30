import { type SharedValue, useAnimatedStyle, useReducedMotion } from 'react-native-reanimated'
import { useBarBottomPadding, useIsWideLayout } from 'shared/ui/layout'
import { INDENTS, MIN_TOUCH_TARGET } from 'shared/ui/theme'
import { getQueueClipWindow } from '../../lib/queueClipWindow'
import { getQueueFlightOffset } from '../../lib/queueFlightOffset'
import { getFullscreenFavoritesRect } from '../../lib/queueMorphGeometry'
import { getWideQueuePanelWidth } from '../../lib/wideFullscreenPlayerLayout'
import { useExpandFlightGeometry } from '../../model/expandFlightContext'
import { playlistScrollYSv } from '../../model/playlistScrollY'
import { queuePagerPageHeightSv, queuePagerProgressSv } from '../../model/queuePagerState'
import { usePlayerViewport } from '../../model/usePlayerViewport'
import { headerControlTop } from '../FullscreenContent/expandedControlsStyles'
import { getExpandTitleFlightFromChannels } from './getExpandTitleFlightFromChannels'
import { getQueueFavoritesLocalPose } from './queueFavoritesPose'
import { useQueueClipWindowStyle } from './useQueueClipWindowStyle'

/**
 * Animated pose and frame of the persistent favorites cluster: it emerges
 * from behind the fullscreen title during the expand flight, then flies from
 * the fullscreen TrackInfoRow slot into the compact queue row favorites slot
 * over the artwork window, following the queue scroll and pager column and
 * clipping under the panel edge (wide: it stays on its slot and shifts left
 * with the queue panel). The queue term is blended in local space and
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
  const isWide = useIsWideLayout()
  const reducedMotion = useReducedMotion()
  const channels = useExpandFlightGeometry()
  const panelWidth = getWideQueuePanelWidth(windowWidth)
  const fullRect = getFullscreenFavoritesRect({
    fontScale,
    fullScreenHeight: windowHeight,
    insetsLeft: insets.left,
    insetsRight: insets.right,
    insetsTop: insets.top,
    screenWidth: windowWidth,
    wide: isWide,
    wideBottomInset: bottomPadding,
  })
  const clipTop = headerControlTop(insets.top) + MIN_TOUCH_TARGET + INDENTS.low

  const clipWindowStyle = useQueueClipWindowStyle(
    isQueueSurface,
    clipTop,
    morphProgress,
    progress,
    isWide,
  )
  const poseStyle = useAnimatedStyle(() => {
    const p = progress.value
    const q = morphProgress.value
    const clip = getQueueClipWindow({
      clipTop,
      expandProgress: p,
      fullScreenHeight: channels.fullScreenHeightShared.value,
      isQueueSurface,
      morphProgress: q,
      pageHeight: queuePagerPageHeightSv.value,
      wide: isWide,
    })
    const pose = getQueueFavoritesLocalPose(
      p,
      getExpandTitleFlightFromChannels(channels),
      channels,
      reducedMotion,
      getQueueFlightOffset({
        expandP: p,
        morphQ: q,
        pageHeight: queuePagerPageHeightSv.value,
        pagerProgress: queuePagerProgressSv.value,
        panelWidth,
        reducedMotion,
        scrollY: playlistScrollYSv.value,
        wide: isWide,
      }),
      clip.layerOffsetY,
      isWide,
    )

    return {
      opacity: pose.opacity,
      transform: [{ translateX: pose.translateX }, { translateY: pose.translateY }],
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
