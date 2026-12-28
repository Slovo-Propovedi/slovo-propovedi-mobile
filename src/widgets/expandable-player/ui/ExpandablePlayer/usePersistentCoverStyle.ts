import { useAtom } from '@reatom/npm-react'
import { type SharedValue, useAnimatedStyle, useReducedMotion } from 'react-native-reanimated'
import { searchFocusMorphDriver } from 'widgets/search-island/@x/morphDrivers'
import { useBarBottomPadding } from 'shared/ui/layout'
import { INDENTS, MIN_TOUCH_TARGET } from 'shared/ui/theme'
import { getFullscreenArtworkFit } from '../../lib/fullscreenArtworkLayout'
import { MINI_PILL_TUCK_DISTANCE } from '../../lib/getMiniPlayerGeometry'
import { getQueueClipWindow } from '../../lib/queueClipWindow'
import { getQueueFlightOffset } from '../../lib/queueFlightOffset'
import { useMiniPillShiftTranslateY } from '../../lib/useMiniPillShiftTranslateY'
import { useExpandFlightGeometry } from '../../model/expandFlightContext'
import { miniPillOpacitySv } from '../../model/miniPillFade'
import { playlistScrollYSv } from '../../model/playlistScrollY'
import { queuePagerPageHeightSv, queuePagerProgressSv } from '../../model/queuePagerState'
import { showDetailsAtom } from '../../model/showDetailsAtom'
import { usePlayerViewport } from '../../model/usePlayerViewport'
import { headerControlTop } from '../FullscreenContent/expandedControlsStyles'
import { getFullscreenMiddleArea } from '../FullscreenContent/useFullscreenCollapseStyles'
import { useExpandFlightDerived } from './expandFlightDerivedContext'
import { getExpandArtworkFlightFromChannels } from './getExpandArtworkFlightFromChannels'
import { getQueueCoverLocalPose } from './queueCoverPose'
import { useQueueClipWindowStyle } from './useQueueClipWindowStyle'

/**
 * Animated pose and render-time layer frame of the persistent cover. Flight
 * geometry comes from the SAME shared pre-paint channels the container and the
 * pill-content ride read, so every layer stays on one path at any drag speed.
 * The cover also owns the cover ↔ queue flight: over the artwork window it
 * shrinks and travels to the compact queue slot, follows the queue scroll and
 * clips under the panel edge. Never hides for the queue (only for details).
 * @param input - Cover state and measured tab-row height.
 * @param input.isQueueSurface - Whether the queue surface owns the clip window.
 * @param input.morphProgress - Queue morph progress (0 = cover, 1 = list).
 * @param input.progress - Expand/collapse progress (0 = mini pill, 1 = fullscreen).
 * @param input.tabBarHeight - Measured height of the floating tab row.
 */
export const usePersistentCoverStyle = ({
  isQueueSurface,
  morphProgress,
  progress,
  tabBarHeight,
}: {
  isQueueSurface: boolean
  morphProgress: SharedValue<number>
  progress: SharedValue<number>
  tabBarHeight: number
}) => {
  const { fontScale, height: windowHeight, insets, width: windowWidth } = usePlayerViewport()
  const bottomPadding = useBarBottomPadding()
  const reducedMotion = useReducedMotion()
  const [showDetails] = useAtom(showDetailsAtom)
  const channels = useExpandFlightGeometry()
  const derivedFlight = useExpandFlightDerived()
  // Shared values only: driver objects carry the Reatom atom Worklets freezes.
  const focusProgress = searchFocusMorphDriver.progress
  const pillShift = useMiniPillShiftTranslateY(tabBarHeight)
  const middleArea = getFullscreenMiddleArea(
    { height: windowHeight, width: windowWidth },
    bottomPadding,
    fontScale,
  )
  const fit = getFullscreenArtworkFit({
    fontScale,
    insetsLeft: insets.left,
    insetsRight: insets.right,
    insetsTop: insets.top,
    middleAreaHeight: middleArea.height,
    width: windowWidth,
  })
  const clipTop = headerControlTop(insets.top) + MIN_TOUCH_TARGET + INDENTS.low

  const clipWindowStyle = useQueueClipWindowStyle(isQueueSurface, clipTop, morphProgress, progress)

  const poseStyle = useAnimatedStyle(() => {
    const flight = derivedFlight?.value.artwork ?? getExpandArtworkFlightFromChannels(channels)
    const p = progress.value
    const tuckY = (MINI_PILL_TUCK_DISTANCE * focusProgress.value + pillShift.value) * (1 - p)
    const clip = getQueueClipWindow({
      clipTop,
      expandProgress: p,
      fullScreenHeight: channels.fullScreenHeightShared.value,
      isQueueSurface,
      morphProgress: morphProgress.value,
      pageHeight: queuePagerPageHeightSv.value,
    })
    const pose = getQueueCoverLocalPose(
      p,
      flight,
      channels,
      reducedMotion,
      tuckY,
      getQueueFlightOffset({
        expandP: p,
        morphQ: morphProgress.value,
        pageHeight: queuePagerPageHeightSv.value,
        pagerProgress: queuePagerProgressSv.value,
        reducedMotion,
        scrollY: playlistScrollYSv.value,
      }),
    )

    return {
      borderRadius: pose.borderRadius,
      opacity: showDetails ? 0 : p > 0 ? 1 : miniPillOpacitySv.value,
      transform: [
        { translateX: pose.translateX },
        { translateY: pose.translateY + clip.layerOffsetY },
        { scaleX: pose.scaleX },
        { scaleY: pose.scaleY },
      ],
    }
  })

  return {
    clipTop,
    clipWindowStyle,
    frame: {
      height: fit.size,
      left: fit.left,
      top: fit.top,
      width: fit.size,
    },
    poseStyle,
  }
}
