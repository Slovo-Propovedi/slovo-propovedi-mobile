import { useAtom } from '@reatom/npm-react'
import {
  type SharedValue,
  useAnimatedStyle,
  useDerivedValue,
  useReducedMotion,
} from 'react-native-reanimated'
import { useBarBottomPadding } from 'shared/ui/layout'
import { FONT_SIZES, INDENTS, MIN_TOUCH_TARGET, type ThemeColors } from 'shared/ui/theme'
import { getQueueFlightOffset } from '../../lib/queueFlightOffset'
import { getQueueCompactSlots } from '../../lib/queueMorphGeometry'
import { getQueueMorphWindowProgress } from '../../lib/queueMorphPose'
import { FULLSCREEN_TRACK_FONT_SIZE } from '../../lib/trackTextMetrics'
import { useExpandFlightGeometry } from '../../model/expandFlightContext'
import { playlistScrollYSv } from '../../model/playlistScrollY'
import { queuePagerPageHeightSv, queuePagerProgressSv } from '../../model/queuePagerState'
import { showDetailsAtom } from '../../model/showDetailsAtom'
import { usePlayerViewport } from '../../model/usePlayerViewport'
import { headerControlTop } from '../FullscreenContent/expandedControlsStyles'
import { useExpandFlightDerived } from './expandFlightDerivedContext'
import { getLocalQueueTitlePose } from './expandQueueTitleLocalPose'
import { getTitleMarqueeViewportWidth } from './expandTitlePose'
import { getExpandTitleFlightFromChannels } from './getExpandTitleFlightFromChannels'
import { getExpandTitleFullRect } from './getExpandTitleFullRect'
import { useQueueClipWindowStyle } from './useQueueClipWindowStyle'
import { useTitleColorStyles } from './useTitleColorStyles'

/**
 * Shared styles of the persistent title block: the same flight channels as the
 * cover and container drive its transform-only growth, then the queue morph
 * carries the block to the compact queue row slot. The fullscreen base frame is
 * committed from the layout constants; the clip window cuts the queue-scrolled
 * block at the panel edge. Also returns the shared colour styles and marquee
 * viewport.
 * @param input - Title style input.
 * @param input.currentTheme - Active theme (rest text colour source).
 * @param input.isQueueSurface - Whether the queue surface owns the clip window.
 * @param input.morphProgress - Queue morph progress (0 = cover, 1 = list).
 * @param input.progress - Expand/collapse progress (0 = mini pill, 1 = fullscreen).
 */
export const usePersistentTitleStyle = ({
  currentTheme,
  isQueueSurface,
  morphProgress,
  progress,
}: {
  currentTheme: ThemeColors
  isQueueSurface: boolean
  morphProgress: SharedValue<number>
  progress: SharedValue<number>
}) => {
  const { fontScale, height: windowHeight, insets, width: windowWidth } = usePlayerViewport()
  const bottomPadding = useBarBottomPadding()
  const reducedMotion = useReducedMotion()
  const channels = useExpandFlightGeometry()
  const derivedFlight = useExpandFlightDerived()
  const [showDetails] = useAtom(showDetailsAtom)
  const isHidden = showDetails
  const fullRect = getExpandTitleFullRect({
    fontScale,
    fullScreenHeight: windowHeight,
    insetsLeft: insets.left,
    insetsRight: insets.right,
    insetsTop: insets.top,
    screenWidth: windowWidth,
    wideBottomInset: bottomPadding,
  })
  const clipTop = headerControlTop(insets.top) + MIN_TOUCH_TARGET + INDENTS.low
  const { subtitleColorStyle, titleColorStyle } = useTitleColorStyles(currentTheme, progress)
  const clipWindowStyle = useQueueClipWindowStyle(isQueueSurface, clipTop)
  const pose = useDerivedValue(() => {
    const flight = derivedFlight?.value.title ?? getExpandTitleFlightFromChannels(channels)

    return getLocalQueueTitlePose(
      progress.value,
      flight,
      channels,
      reducedMotion,
      getQueueFlightOffset({
        expandP: progress.value,
        morphQ: morphProgress.value,
        pageHeight: queuePagerPageHeightSv.value,
        pagerProgress: queuePagerProgressSv.value,
        reducedMotion,
        scrollY: playlistScrollYSv.value,
      }),
    )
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
  const viewportWidth = useDerivedValue(() => {
    const flight = derivedFlight?.value.title ?? getExpandTitleFlightFromChannels(channels)
    const baseWidth = getTitleMarqueeViewportWidth(progress.value, flight)
    const queueProgress = morphProgress.value
    if (queueProgress <= 0) return baseWidth

    const compact = getQueueCompactSlots(channels).title
    const t = getQueueMorphWindowProgress(queueProgress)
    const compactViewport = compact.width / (FONT_SIZES.lg / FULLSCREEN_TRACK_FONT_SIZE)

    return baseWidth + (compactViewport - baseWidth) * t
  })

  return {
    clipStyle,
    clipTop,
    clipWindowStyle,
    contentStyle,
    frame: {
      height: fullRect.height,
      left: fullRect.left,
      top: fullRect.top - (isQueueSurface ? clipTop : 0),
      width: fullRect.width,
    },
    isHidden,
    outerStyle,
    subtitleColorStyle,
    titleColorStyle,
    viewportWidth,
  }
}
