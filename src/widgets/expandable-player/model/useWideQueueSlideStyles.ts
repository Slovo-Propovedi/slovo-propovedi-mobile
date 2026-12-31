import { type ViewStyle } from 'react-native'
import { type AnimatedStyle, type SharedValue, useAnimatedStyle } from 'react-native-reanimated'
import {
  getWidePlayerComposition,
  getWideQueueContentShiftX,
  getWideQueuePanelOpacity,
  getWideQueuePanelWidth,
} from '../lib/wideFullscreenPlayerLayout'
import { usePlayerWindowSize } from './usePlayerWindowSize'

/**
 * Styles of the wide fullscreen queue panel: the main content shifts left by
 * half the panel width, then the panel fades in place at the right edge of the
 * centered player composition. Both styles are driven by the shared queue morph
 * progress; on the narrow layout they are undefined so callers stay on the
 * cover/queue branch swap.
 * @param input - Layout flag and shared morph progress.
 * @param input.isWide - Whether the wide layout applies.
 * @param input.morphProgress - Queue morph progress (0 = closed, 1 = open).
 */
export const useWideQueueSlideStyles = ({
  isWide,
  morphProgress,
}: {
  isWide: boolean
  morphProgress: SharedValue<number>
}): {
  composition: { offsetX: number; width: number }
  contentShiftStyle: AnimatedStyle<ViewStyle> | undefined
  panelLeft: number
  panelWidth: number
  queuePanelStyle: AnimatedStyle<ViewStyle> | undefined
} => {
  const { width } = usePlayerWindowSize()
  const composition = getWidePlayerComposition(width)
  const panelWidth = getWideQueuePanelWidth(width)
  const panelLeft = composition.offsetX + composition.width - panelWidth
  const contentShiftStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: getWideQueueContentShiftX(morphProgress.value, panelWidth) }],
  }))
  const queuePanelStyle = useAnimatedStyle(() => ({
    opacity: getWideQueuePanelOpacity(morphProgress.value),
  }))

  if (!isWide)
    return {
      composition,
      contentShiftStyle: undefined,
      panelLeft,
      panelWidth,
      queuePanelStyle: undefined,
    }

  return { composition, contentShiftStyle, panelLeft, panelWidth, queuePanelStyle }
}
