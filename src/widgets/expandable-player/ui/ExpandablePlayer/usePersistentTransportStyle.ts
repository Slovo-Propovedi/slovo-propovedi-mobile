import {
  interpolateColor,
  type SharedValue,
  useAnimatedStyle,
  useDerivedValue,
  useReducedMotion,
} from 'react-native-reanimated'
import { searchFocusMorphDriver } from 'widgets/search-island/@x/morphDrivers'
import { useBarBottomPadding } from 'shared/ui/layout'
import { COLORS, type ThemeColors } from 'shared/ui/theme'
import { clamp01 } from '../../lib/expandStages'
import { MINI_PILL_TUCK_DISTANCE } from '../../lib/getMiniPlayerGeometry'
import { useMiniPillShiftTranslateY } from '../../lib/useMiniPillShiftTranslateY'
import { useExpandFlightGeometry } from '../../model/expandFlightContext'
import { miniPillOpacitySv } from '../../model/miniPillFade'
import { usePlayerViewport } from '../../model/usePlayerViewport'
import { useExpandFlightDerived } from './expandFlightDerivedContext'
import { getTitleColorProgress } from './expandTitleColor'
import { getLocalExpandTransportPose, getTransportSlotStyle } from './expandTransportLocalPose'
import { getExpandTransportFlightFromChannels } from './getExpandTransportFlightFromChannels'
import { getFullscreenTransportGeometry } from './getFullscreenTransportGeometry'

/**
 * Shared styles of the persistent transport: the container-local slot poses
 * derived from the same flight channels as the cover and title, the pill tuck
 * and fade at the collapsed rest, the fullscreen row box and the title-synced
 * icon colour.
 * @param input - Transport style input.
 * @param input.currentTheme - Active theme (rest icon colour source).
 * @param input.progress - Expand/collapse progress (0 = mini pill, 1 = fullscreen).
 * @param input.tabBarHeight - Measured height of the floating tab row.
 */
export const usePersistentTransportStyle = ({
  currentTheme,
  progress,
  tabBarHeight,
}: {
  currentTheme: ThemeColors
  progress: SharedValue<number>
  tabBarHeight: number
}) => {
  const { height: windowHeight, insets, width: windowWidth } = usePlayerViewport()
  const bottomPadding = useBarBottomPadding()
  const reducedMotion = useReducedMotion()
  const channels = useExpandFlightGeometry()
  const derivedFlight = useExpandFlightDerived()
  const focusProgress = searchFocusMorphDriver.progress
  const pillShift = useMiniPillShiftTranslateY(tabBarHeight)
  const fullScreenHeight = windowHeight
  const fullscreen = getFullscreenTransportGeometry({
    bottomInset: bottomPadding,
    fullScreenHeight,
    insetsLeft: insets.left,
    insetsRight: insets.right,
    screenWidth: windowWidth,
  })
  const localPose = useDerivedValue(() => {
    const flight = derivedFlight?.value.transport ?? getExpandTransportFlightFromChannels(channels)
    const p = progress.value
    const tuckY = (MINI_PILL_TUCK_DISTANCE * focusProgress.value + pillShift.value) * (1 - p)

    return getLocalExpandTransportPose(p, flight, channels, reducedMotion, tuckY)
  })
  const nextStyle = useAnimatedStyle(() => {
    const p = progress.value
    const fade = p > 0 ? 1 : miniPillOpacitySv.value

    return getTransportSlotStyle(localPose.value.next, fade)
  })
  const playStyle = useAnimatedStyle(() => {
    const p = progress.value
    const fade = p > 0 ? 1 : miniPillOpacitySv.value

    return getTransportSlotStyle(localPose.value.play, fade)
  })
  const prevStyle = useAnimatedStyle(() => {
    const p = progress.value
    const fade = p > 0 ? 1 : miniPillOpacitySv.value

    return getTransportSlotStyle(localPose.value.prev, fade)
  })
  const iconColorStyle = useAnimatedStyle(() => {
    const p = clamp01(progress.value)
    if (reducedMotion) return { color: p > 0 ? COLORS.white : currentTheme.text }

    return {
      color: interpolateColor(
        getTitleColorProgress(progress.value),
        [0, 1],
        [currentTheme.text, COLORS.white],
      ),
    }
  })
  const rowStyle = {
    alignItems: 'flex-start' as const,
    height: fullScreenHeight,
    left: 0,
    paddingLeft: fullscreen.contentLeft,
    paddingRight: windowWidth - fullscreen.contentLeft - fullscreen.contentWidth,
    paddingTop: fullscreen.rowTop,
    position: 'absolute' as const,
    top: 0,
    width: windowWidth,
  }
  const anchorStyle = {
    height: fullscreen.rowHeight,
    left: fullscreen.contentLeft,
    position: 'absolute' as const,
    top: fullscreen.rowTop,
    width: fullscreen.contentWidth,
  }

  return {
    anchorStyle,
    iconColorStyle,
    nextStyle,
    playStyle,
    prevStyle,
    rowStyle,
  }
}
