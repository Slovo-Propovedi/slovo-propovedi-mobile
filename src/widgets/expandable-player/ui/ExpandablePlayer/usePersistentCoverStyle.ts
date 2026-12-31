import { useAtom } from '@reatom/npm-react'
import { type SharedValue, useReducedMotion } from 'react-native-reanimated'
import { useBarBottomPadding, useIsWideLayout } from 'shared/ui/layout'
import { INDENTS, MIN_TOUCH_TARGET } from 'shared/ui/theme'
import { getFullscreenArtworkFit } from '../../lib/fullscreenArtworkLayout'
import { usePillTuckDrivers } from '../../lib/usePillTuckDrivers'
import {
  getWidePlayerComposition,
  getWideQueuePanelWidth,
} from '../../lib/wideFullscreenPlayerLayout'
import { useExpandFlightGeometry } from '../../model/expandFlightContext'
import { showDetailsAtom } from '../../model/showDetailsAtom'
import { usePlayerViewport } from '../../model/usePlayerViewport'
import { headerControlTop } from '../FullscreenContent/expandedControlsStyles'
import { getFullscreenMiddleArea } from '../FullscreenContent/useFullscreenCollapseStyles'
import { usePersistentCoverPoseStyle } from './usePersistentCoverPoseStyle'
import { useQueueClipWindowStyle } from './useQueueClipWindowStyle'

/**
 * Animated pose and render-time layer frame of the persistent cover. Flight
 * geometry comes from the SAME shared pre-paint channels the container and the
 * pill-content ride read, so every layer stays on one path at any drag speed.
 * The cover also owns the cover ↔ queue flight: over the artwork window it
 * shrinks and travels to the compact queue slot, follows the queue scroll and
 * clips under the panel edge (wide: it stays on its slot and shifts left with
 * the queue panel). Never hides for the queue (only for details).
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
  const isWide = useIsWideLayout()
  const reducedMotion = useReducedMotion()
  const [showDetails] = useAtom(showDetailsAtom)
  const channels = useExpandFlightGeometry()
  // Shared values only: driver objects carry the Reatom atom Worklets freezes.
  const { focusProgress, pillShift } = usePillTuckDrivers(tabBarHeight)
  const panelWidth = getWideQueuePanelWidth(windowWidth)
  const wideOffsetX = isWide ? getWidePlayerComposition(windowWidth).offsetX : 0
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
    wide: isWide,
    width: windowWidth,
  })
  const clipTop = headerControlTop(insets.top) + MIN_TOUCH_TARGET + INDENTS.low

  const clipWindowStyle = useQueueClipWindowStyle(
    isQueueSurface,
    clipTop,
    morphProgress,
    progress,
    isWide,
  )
  const poseStyle = usePersistentCoverPoseStyle({
    channels,
    clipTop,
    isQueueSurface,
    isWide,
    morphProgress,
    panelWidth,
    progress,
    reducedMotion,
    showDetails,
    tuckFocusProgress: focusProgress,
    tuckPillShift: pillShift,
  })

  return {
    clipTop,
    clipWindowStyle,
    frame: {
      height: fit.size,
      left: fit.left + wideOffsetX,
      top: fit.top,
      width: fit.size,
    },
    poseStyle,
  }
}
