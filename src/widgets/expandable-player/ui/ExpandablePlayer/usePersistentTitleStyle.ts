import { useAtom } from '@reatom/npm-react'
import { Dimensions, useWindowDimensions } from 'react-native'
import {
  interpolateColor,
  type SharedValue,
  useAnimatedStyle,
  useDerivedValue,
  useReducedMotion,
} from 'react-native-reanimated'
import { useBarBottomPadding, useOrientationInsets } from 'shared/ui/layout'
import { COLORS, PLAYER_SUBTITLE_ALPHA, type ThemeColors, withAlpha } from 'shared/ui/theme'
import { useExpandFlightGeometry } from '../../model/expandFlightContext'
import { queueMorphActiveSv } from '../../model/queueMorphActive'
import { showDetailsAtom } from '../../model/showDetailsAtom'
import { showPlaylistAtom } from '../../model/showPlaylistAtom'
import { getTitleColorProgress } from './expandTitleColor'
import { getLocalExpandTitlePose } from './expandTitleLocalPose'
import { getTitleMarqueeViewportWidth } from './expandTitlePose'
import { getExpandTitleFlightFromChannels } from './getExpandTitleFlightFromChannels'
import { getExpandTitleFullRect } from './getExpandTitleFullRect'

const clamp01 = (value: number): number => {
  'worklet'
  return Math.min(Math.max(value, 0), 1)
}

/**
 * Shared styles of the persistent title block: the same flight channels as the
 * cover and container drive its transform-only growth; the fullscreen base
 * frame is committed from the layout constants. Also returns the shared
 * fullscreen/reduced-motion colour styles and marquee viewport.
 * @param input - Title style input.
 * @param input.currentTheme - Active theme (rest text colour source).
 * @param input.progress - Expand/collapse progress (0 = mini pill, 1 = fullscreen).
 */
export const usePersistentTitleStyle = ({
  currentTheme,
  progress,
}: {
  currentTheme: ThemeColors
  progress: SharedValue<number>
}) => {
  const { fontScale, height: windowHeight, width: windowWidth } = useWindowDimensions()
  const bottomPadding = useBarBottomPadding()
  const insets = useOrientationInsets()
  const reducedMotion = useReducedMotion()
  const channels = useExpandFlightGeometry()
  const [showDetails] = useAtom(showDetailsAtom)
  const [showPlaylist] = useAtom(showPlaylistAtom)
  const isHidden = showDetails || showPlaylist
  const fullTitleColor = COLORS.white
  const fullSubtitleColor = withAlpha(COLORS.white, PLAYER_SUBTITLE_ALPHA)
  const fullRect = getExpandTitleFullRect({
    fontScale,
    fullScreenHeight: Math.min(Dimensions.get('screen').height, windowHeight),
    insetsLeft: insets.left,
    insetsRight: insets.right,
    screenWidth: windowWidth,
    wideBottomInset: bottomPadding,
  })

  const outerStyle = useAnimatedStyle(() => {
    const flight = getExpandTitleFlightFromChannels(channels)
    const pose = getLocalExpandTitlePose(progress.value, flight, channels, reducedMotion)
    const hidden = isHidden || (queueMorphActiveSv.value && progress.value >= 1)

    return {
      opacity: hidden ? 0 : 1,
      transform: [{ translateX: pose.translateX }, { translateY: pose.translateY }],
    }
  })
  const clipStyle = useAnimatedStyle(() => {
    const flight = getExpandTitleFlightFromChannels(channels)
    const pose = getLocalExpandTitlePose(progress.value, flight, channels, reducedMotion)

    return { transform: [{ scaleX: pose.clipScaleX }, { scaleY: pose.clipScaleY }] }
  })
  const contentStyle = useAnimatedStyle(() => {
    const flight = getExpandTitleFlightFromChannels(channels)
    const pose = getLocalExpandTitlePose(progress.value, flight, channels, reducedMotion)

    return { transform: [{ scaleX: pose.contentScaleX }, { scaleY: pose.contentScaleY }] }
  })
  const titleColorStyle = useAnimatedStyle(() => {
    const p = clamp01(progress.value)

    if (reducedMotion) return { color: p > 0 ? fullTitleColor : currentTheme.text }

    return {
      color: interpolateColor(
        getTitleColorProgress(progress.value),
        [0, 1],
        [currentTheme.text, fullTitleColor],
      ),
    }
  })
  const subtitleColorStyle = useAnimatedStyle(() => {
    const p = clamp01(progress.value)
    if (reducedMotion) return { color: p > 0 ? fullSubtitleColor : currentTheme.text }

    return {
      color: interpolateColor(
        getTitleColorProgress(progress.value),
        [0, 1],
        [currentTheme.text, fullSubtitleColor],
      ),
    }
  })
  const viewportWidth = useDerivedValue(() => {
    const flight = getExpandTitleFlightFromChannels(channels)

    return getTitleMarqueeViewportWidth(progress.value, flight)
  })

  return {
    clipStyle,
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
