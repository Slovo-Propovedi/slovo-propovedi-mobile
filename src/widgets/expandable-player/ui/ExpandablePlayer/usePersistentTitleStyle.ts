import { useAtom } from '@reatom/npm-react'
import { type SharedValue, useAnimatedStyle, useReducedMotion } from 'react-native-reanimated'
import { useBarBottomPadding, useIsWideLayout } from 'shared/ui/layout'
import { INDENTS, MIN_TOUCH_TARGET, type ThemeColors } from 'shared/ui/theme'
import { usePillTuckDrivers } from '../../lib/usePillTuckDrivers'
import { getWideQueuePanelWidth } from '../../lib/wideFullscreenPlayerLayout'
import { useExpandFlightGeometry } from '../../model/expandFlightContext'
import { showDetailsAtom } from '../../model/showDetailsAtom'
import { usePlayerViewport } from '../../model/usePlayerViewport'
import { headerControlTop } from '../FullscreenContent/expandedControlsStyles'
import { getExpandTitleFullRect } from './getExpandTitleFullRect'
import { useQueueClipWindowStyle } from './useQueueClipWindowStyle'
import { useTitleColorStyles } from './useTitleColorStyles'
import { useTitleQueuePose } from './useTitleQueuePose'
import { useTitleQueueViewportWidth } from './useTitleQueueViewportWidth'

/**
 * Shared styles of the persistent title block: the same flight channels as the
 * cover and container drive its transform-only growth, then the queue morph
 * carries the block to the compact queue row slot. The fullscreen base frame is
 * committed from the layout constants; the clip window cuts the queue-scrolled
 * block at the panel edge (wide: the block stays on its slot and shifts left
 * with the queue panel, never clipping). Also returns the shared colour styles
 * and marquee viewport.
 * @param input - Title style input.
 * @param input.currentTheme - Active theme (rest text colour source).
 * @param input.isQueueSurface - Whether the queue surface owns the clip window.
 * @param input.morphProgress - Queue morph progress (0 = cover, 1 = list).
 * @param input.progress - Expand/collapse progress (0 = mini pill, 1 = fullscreen).
 * @param input.tabBarHeight - Measured height of the floating tab row.
 */
export const usePersistentTitleStyle = ({
  currentTheme,
  isQueueSurface,
  morphProgress,
  progress,
  tabBarHeight,
}: {
  currentTheme: ThemeColors
  isQueueSurface: boolean
  morphProgress: SharedValue<number>
  progress: SharedValue<number>
  tabBarHeight: number
}) => {
  const { fontScale, height: windowHeight, insets, width: windowWidth } = usePlayerViewport()
  const bottomPadding = useBarBottomPadding()
  const isWide = useIsWideLayout()
  const reducedMotion = useReducedMotion()
  const channels = useExpandFlightGeometry()
  const [showDetails] = useAtom(showDetailsAtom)
  const isHidden = showDetails
  const panelWidth = getWideQueuePanelWidth(windowWidth)
  const fullRect = getExpandTitleFullRect({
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
  const { focusProgress, pillShift } = usePillTuckDrivers(tabBarHeight)
  const { subtitleColorStyle, titleColorStyle } = useTitleColorStyles(currentTheme, progress)
  const clipWindowStyle = useQueueClipWindowStyle(
    isQueueSurface,
    clipTop,
    morphProgress,
    progress,
    isWide,
  )
  const pose = useTitleQueuePose({
    channels,
    clipTop,
    isQueueSurface,
    isWide,
    morphProgress,
    panelWidth,
    progress,
    reducedMotion,
    tuckFocusProgress: focusProgress,
    tuckPillShift: pillShift,
  })
  const outerStyle = useAnimatedStyle(() => ({
    opacity: isHidden ? 0 : 1,
    transform: [{ translateX: pose.value.translateX }, { translateY: pose.value.translateY }],
  }))
  const clipStyle = useAnimatedStyle(() => ({
    transform: [{ scaleX: pose.value.clipScaleX }, { scaleY: pose.value.clipScaleY }],
  }))
  const contentStyle = useAnimatedStyle(() => ({
    transform: [{ scaleX: pose.value.contentScaleX }, { scaleY: pose.value.contentScaleY }],
  }))
  const viewportWidth = useTitleQueueViewportWidth({
    channels,
    isWide,
    morphProgress,
    progress,
  })

  return {
    clipStyle,
    clipTop,
    clipWindowStyle,
    contentStyle,
    frame: {
      height: fullRect.height,
      left: fullRect.left,
      top: fullRect.top,
      width: fullRect.width,
    },
    isHidden,
    outerStyle,
    subtitleColorStyle,
    titleColorStyle,
    viewportWidth,
  }
}
