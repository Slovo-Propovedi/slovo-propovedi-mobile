import { clamp01 } from '../../lib/expandStages'
import { getContainerLocalPoseX } from '../../lib/getContainerLocalPose'
import {
  type ContainerTransformChannels,
  getContainerTransformStyle,
} from '../../lib/getContainerTransformStyle'
import { FAVORITE_CLUSTER_WIDTH } from '../FullscreenContent/favoriteButtonStyles'
import { TITLE_SCALE_START } from './expandTitleEase'
import { type ExpandTitleFlight } from './expandTitlePose'
import { getExpandTitleScreenRect } from './expandTitleScreenRect'
import { phase, smoothstep } from './expandTransportPhase'

/** Container-local reveal pose of the favorites cluster. */
interface ExpandFavoritesPose {
  opacity: number
  translateX: number
}

/**
 * Emergence pose of the favorites cluster from behind the persistent title
 * block: a full cluster width behind its slot at the growth window start,
 * sliding out as the title grows. Opacity stays 0 while the cluster centre is
 * inside the title block's rect and ramps after it clears the trailing edge.
 * Worklet-safe.
 * @param progress - Expand/collapse progress (0 = mini pill, 1 = fullscreen).
 * @param flight - Title flight derived from the shared channels.
 * @param channels - Pre-paint window geometry channels.
 * @param reducedMotion - Reduced motion takes the final pose at once.
 */
export const getExpandFavoritesPose = (
  progress: number,
  flight: ExpandTitleFlight,
  channels: ContainerTransformChannels,
  reducedMotion = false,
): ExpandFavoritesPose => {
  'worklet'
  if (reducedMotion) return { opacity: 1, translateX: 0 }

  const restLeft = flight.fullRect.left + flight.fullRect.width
  const slide = phase(progress, TITLE_SCALE_START, 1)
  const slideOffset = -FAVORITE_CLUSTER_WIDTH * (1 - slide)
  const center = restLeft + FAVORITE_CLUSTER_WIDTH / 2 + slideOffset
  const titleRight = getExpandTitleScreenRect(progress, flight).right
  const clearance = clamp01((center - titleRight) / (FAVORITE_CLUSTER_WIDTH / 2))
  const [{ translateX }, , { scaleX }] = getContainerTransformStyle(progress, channels)
  const screenLeft = center - (FAVORITE_CLUSTER_WIDTH * scaleX) / 2

  return {
    opacity: smoothstep(clearance) * slide,
    translateX: getContainerLocalPoseX(screenLeft, translateX, scaleX, restLeft),
  }
}
