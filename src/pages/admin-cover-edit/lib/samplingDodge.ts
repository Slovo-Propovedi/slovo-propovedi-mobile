import { type Rect } from './samplingGeometry'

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
