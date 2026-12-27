import { getContainerRestRadius } from './getContainerRestRadius'
import {
  type ContainerTransformChannels,
  getContainerTransformStyle,
} from './getContainerTransformStyle'

// Corner radii must stay strictly inside half the local rect: at the pill rest
// the vertical radius lands exactly on H/2, and a float overshoot would make
// SVG clamp BOTH axes proportionally (tall narrow arc from the vertical
// middle). 0.499 is sub-pixel headroom that keeps the circular screen corner
// within 0.2% of R(p).
export const GLASS_CAPSULE_MAX_EXTENT_RATIO = 0.499

interface GlassCapsuleRadii {
  /** Screen-space corner radius actually expressible at this progress. */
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
 *
 * Both radii are clamped to `0.499` of the local box extents and, when a clamp
 * binds (extreme anisotropy), both scale down together to the LARGEST legal
 * circular screen corner (`min(R, 0.499·W·sx, 0.499·H·sy)`) — SVG's own
 * proportional downscale would otherwise pull one axis down against the other
 * and produce an asymmetric tall arc. Worklet-safe: called directly from the
 * SVG animated props worklet.
 * @param progress - Expand/collapse progress (0 = mini pill, 1 = fullscreen).
 * @param channels - Shared pre-paint window geometry channels.
 */
export const getGlassCapsuleRadii = (
  progress: number,
  channels: ContainerTransformChannels,
): GlassCapsuleRadii => {
  'worklet'
  const [, , { scaleX }, { scaleY }] = getContainerTransformStyle(progress, channels)
  const radius = getContainerRestRadius(progress, channels)
  const width = channels.screenWidthShared.value
  const height = channels.fullScreenHeightShared.value
  const legalRadius = Math.min(
    radius,
    GLASS_CAPSULE_MAX_EXTENT_RATIO * width * scaleX,
    GLASS_CAPSULE_MAX_EXTENT_RATIO * height * scaleY,
  )

  return {
    radius: legalRadius,
    rx: legalRadius / scaleX,
    ry: legalRadius / scaleY,
    scaleX,
    scaleY,
  }
}
