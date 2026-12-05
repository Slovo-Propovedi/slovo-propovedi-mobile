import { type SharedValue, withTiming } from 'react-native-reanimated'
import { pointInRect, type Rect } from './samplingGeometry'

export const DODGE_DURATION = 160

/**
 * Horizontal offset that moves the bottom zoom island away from the finger
 * toward the screen side with more free space, clamped inside the screen so the
 * island never touches the finger or leaves the viewport. Returns a translateX
 * delta: negative slides left, positive slides right.
 * @param fingerX - Finger x on screen.
 * @param islandRect - Home bounds of the zoom island.
 * @param screenWidth - Screen width.
 * @param margin - Same edge margin the island home uses; also the finger gap.
 */
export const zoomIslandDodgeX = (
  fingerX: number,
  islandRect: Rect,
  screenWidth: number,
  margin: number,
): number => {
  'worklet'

  const homeLeft = islandRect.left
  const width = islandRect.width
  const maxLeft = Math.max(margin, screenWidth - margin - width)
  // The larger gap between the finger and the screen edges picks the side.
  const toLeft = fingerX >= screenWidth - fingerX
  const desiredLeft = toLeft
    ? Math.min(homeLeft, fingerX - margin - width)
    : Math.max(homeLeft, fingerX + margin)
  const clampedLeft = Math.min(maxLeft, Math.max(margin, desiredLeft))

  return clampedLeft - homeLeft
}

interface IslandDodgeTargets {
  top: number
  zoom: number
}

/**
 * Dodge targets of both glass islands at one touch position. Both islands move
 * only while the mapped touch is a valid bitmap pixel: over the backdrop there
 * is nothing to sample, so an island sliding away there is pointless and
 * jarring. A touch off an island (or off the image) targets home.
 * @param fingerX - Finger x on screen.
 * @param fingerY - Finger y on screen.
 * @param overImage - Whether the touch maps inside the drawn image.
 * @param islandHome - Home bounds of the top confirm/cancel island.
 * @param zoomIslandHome - Home bounds of the bottom zoom island.
 * @param screenWidth - Screen width.
 * @param margin - Same edge margin the island homes use; also the finger gap.
 */
export const islandDodgeTargets = (
  fingerX: number,
  fingerY: number,
  overImage: boolean,
  islandHome: Rect,
  zoomIslandHome: Rect,
  screenWidth: number,
  margin: number,
): IslandDodgeTargets => {
  'worklet'

  return {
    top: overImage && pointInRect(fingerX, fingerY, islandHome) ? 1 : 0,
    zoom:
      overImage && pointInRect(fingerX, fingerY, zoomIslandHome)
        ? zoomIslandDodgeX(fingerX, zoomIslandHome, screenWidth, margin)
        : 0,
  }
}

/**
 * Animates both islands back to their home positions. Used when the sampling
 * gesture ends while the finger still sits over an island.
 * @param dodge - Top island dodge offset.
 * @param zoomIslandDodge - Bottom zoom island dodge offset.
 */
export const resetIslandDodges = (
  dodge: SharedValue<number>,
  zoomIslandDodge: SharedValue<number>,
): void => {
  'worklet'

  if (dodge.value !== 0) dodge.value = withTiming(0, { duration: DODGE_DURATION })
  if (zoomIslandDodge.value !== 0)
    zoomIslandDodge.value = withTiming(0, { duration: DODGE_DURATION })
}
