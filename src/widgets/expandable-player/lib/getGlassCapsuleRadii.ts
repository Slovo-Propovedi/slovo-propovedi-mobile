import { getIsWideLayoutSync } from 'shared/ui/layout'
import { getContainerGeometryStyle } from './getContainerGeometryStyle'
import {
  type ContainerTransformChannels,
  getContainerTransformStyle,
} from './getContainerTransformStyle'

interface GlassCapsuleRadii {
  /** Screen-space corner radius R(p) = restRadius * (1 - p). */
  radius: number
  /** Local SVG rx that projects back to `radius` through the container scaleX. */
  rx: number
  /** Local SVG ry that projects back to `radius` through the container scaleY. */
  ry: number
  scaleX: number
  scaleY: number
}

/**
 * Per-axis compensated SVG capsule radii for the transformed flight glass. The
 * fullscreen-box SVG rect uses `rx = R(p)/sx`, `ry = R(p)/sy`, so after the
 * container's transform the composed corners stay circular at R(p) and the
 * glass silhouette is locked to the content rect on every frame.
 * Worklet-safe: called directly from the SVG animated props worklet.
 * @param progress - Expand/collapse progress (0 = mini pill, 1 = fullscreen).
 * @param channels - Shared pre-paint window geometry channels.
 */
export const getGlassCapsuleRadii = (
  progress: number,
  channels: ContainerTransformChannels,
): GlassCapsuleRadii => {
  'worklet'
  const screenWidth = channels.screenWidthShared.value
  const fullScreenHeight = channels.fullScreenHeightShared.value
  const isWideLayout = getIsWideLayoutSync(screenWidth, fullScreenHeight, channels.forceWide)
  const geometry = getContainerGeometryStyle({
    barProgress: isWideLayout ? 0 : channels.barProgress.value,
    contentWidth: channels.contentWidthShared.value,
    fullScreenHeight,
    isWideLayout,
    progress,
    screenWidth,
    tabBarHeight: channels.tabBarHeightShared.value,
    wideBottomInset: channels.wideBottomInsetShared.value,
  })
  const [, , { scaleX }, { scaleY }] = getContainerTransformStyle(progress, channels)
  const radius = geometry.borderTopLeftRadius

  return {
    radius,
    rx: radius / scaleX,
    ry: radius / scaleY,
    scaleX,
    scaleY,
  }
}
