import { getIsWideLayoutSync } from 'shared/ui/layout'
import { type ContainerTransformChannels } from './getContainerTransformStyle'
import { getMiniPlayerGeometry } from './getMiniPlayerGeometry'

/**
 * Container corner radius at expand/collapse progress p: the resting pill
 * radius scaled down to zero at the fullscreen rest (`R(p) = restRadius·(1−p)`).
 * Worklet-safe: consumed by `getGlassCapsuleRadii`, which derives the SVG
 * capsule's per-axis compensated rx/ry on the UI thread.
 * @param progress - Expand/collapse progress (0 = mini pill, 1 = fullscreen).
 * @param channels - Shared pre-paint window geometry channels.
 */
export const getContainerRestRadius = (
  progress: number,
  channels: ContainerTransformChannels,
): number => {
  'worklet'
  const screenWidth = channels.screenWidthShared.value
  const fullScreenHeight = channels.fullScreenHeightShared.value
  const isWideLayout = getIsWideLayoutSync(screenWidth, fullScreenHeight, channels.forceWide)
  const rest = getMiniPlayerGeometry({
    barProgress: isWideLayout ? 0 : channels.barProgress.value,
    contentWidth: channels.contentWidthShared.value,
    fullScreenHeight,
    isWideLayout,
    screenWidth,
    tabBarHeight: channels.tabBarHeightShared.value,
    wideBottomInset: channels.wideBottomInsetShared.value,
  })
  const expand = Math.min(Math.max(progress, 0), 1)

  return rest.radius * (1 - expand)
}
