import {
  interpolateColor,
  type SharedValue,
  useAnimatedStyle,
  useDerivedValue,
  useReducedMotion,
} from 'react-native-reanimated'
import { useBarBottomPadding, useIsWideLayout } from 'shared/ui/layout'
import { COLORS, type ThemeColors } from 'shared/ui/theme'
import { getPillTuckScreenY } from '../../lib/pillGroupPose'
import { usePillTuckDrivers } from '../../lib/usePillTuckDrivers'
import {
  getWideQueueLayerShiftX,
  getWideQueuePanelWidth,
} from '../../lib/wideFullscreenPlayerLayout'
import { useExpandFlightGeometry } from '../../model/expandFlightContext'
import { miniPillOpacitySv } from '../../model/miniPillFade'
import { usePlayerViewport } from '../../model/usePlayerViewport'
import { getTransportIconColorProgress } from './expandTransportColor'
import { getLocalExpandTransportPose, getTransportSlotStyle } from './expandTransportLocalPose'
import { getExpandTransportFlightFromChannels } from './getExpandTransportFlightFromChannels'
import { getFullscreenTransportGeometry } from './getFullscreenTransportGeometry'

/**
 * Shared styles of the persistent transport: the container-local slot poses
 * derived from the same flight channels as the cover and title, the pill tuck
 * and fade at the collapsed rest, the fullscreen row box and the title-synced
 * icon colour. On the wide layout every slot also shifts left with the sliding
 * queue panel, so the trio stays glued to the shifted fullscreen row.
 * @param input - Transport style input.
 * @param input.currentTheme - Active theme (rest icon colour source).
 * @param input.morphProgress - Queue morph progress (0 = cover, 1 = list).
 * @param input.progress - Expand/collapse progress (0 = mini pill, 1 = fullscreen).
 * @param input.tabBarHeight - Measured height of the floating tab row.
 */
export const usePersistentTransportStyle = ({
  currentTheme,
  morphProgress,
  progress,
  tabBarHeight,
}: {
  currentTheme: ThemeColors
  morphProgress: SharedValue<number>
  progress: SharedValue<number>
  tabBarHeight: number
}) => {
  const { height: windowHeight, insets, width: windowWidth } = usePlayerViewport()
  const bottomPadding = useBarBottomPadding()
  const isWide = useIsWideLayout()
  const reducedMotion = useReducedMotion()
  const channels = useExpandFlightGeometry()
  const { focusProgress, pillShift } = usePillTuckDrivers(tabBarHeight)
  const panelWidth = getWideQueuePanelWidth(windowWidth)
  const fullScreenHeight = windowHeight
  const fullscreen = getFullscreenTransportGeometry({
    bottomInset: bottomPadding,
    fullScreenHeight,
    insetsLeft: insets.left,
    insetsRight: insets.right,
    screenWidth: windowWidth,
    wide: isWide,
  })
  const localPose = useDerivedValue(() => {
    const flight = getExpandTransportFlightFromChannels(channels)
    const p = progress.value
    const tuckY = getPillTuckScreenY(focusProgress.value, pillShift.value, p)
    const shiftX = getWideQueueLayerShiftX(morphProgress.value, panelWidth, isWide)

    return getLocalExpandTransportPose(p, flight, channels, reducedMotion, tuckY, shiftX)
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
  const iconColorStyle = useAnimatedStyle(() => ({
    color: interpolateColor(
      getTransportIconColorProgress(progress.value),
      [0, 1],
      [currentTheme.text, COLORS.white],
    ),
  }))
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
