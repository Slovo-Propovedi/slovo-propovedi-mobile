export interface Rect {
  height: number
  left: number
  top: number
  width: number
}

export interface SquareOrigin {
  left: number
  top: number
}

export const SQUARE_SIZE = 54
export const SAMPLING_BUTTON_SIZE = 56
export const SAMPLING_BUTTON_GAP = 8
export const SAMPLING_MARGIN = 16

// The sampling island holds the checkmark and cancel buttons side by side, so
// its bounds (not a single button's) are what the dodge logic must clear.
export const SAMPLING_ISLAND_WIDTH = SAMPLING_BUTTON_SIZE * 2 + SAMPLING_BUTTON_GAP

// Distance between the finger and the floating square's nearest corner: the
// square must never sit directly under the finger that is sampling. The value
// is repeated inside the worklet's default parameter below because the
// Reanimated babel plugin does not capture a module binding referenced only by a
// default-parameter expression: `gap = SQUARE_GAP` crashed the UI thread with
// `Property 'SQUARE_GAP' doesn't exist`.

/**
 * Fits an image into a container the way `contentFit='contain'` does, keeping
 * the aspect ratio and centering it on both axes.
 * @param containerWidth - Container width.
 * @param containerHeight - Container height.
 * @param imageWidth - Source image width.
 * @param imageHeight - Source image height.
 */
export const containRect = (
  containerWidth: number,
  containerHeight: number,
  imageWidth: number,
  imageHeight: number,
): Rect => {
  if (containerWidth <= 0 || containerHeight <= 0 || imageWidth <= 0 || imageHeight <= 0)
    return { height: 0, left: 0, top: 0, width: 0 }

  const scale = Math.min(containerWidth / imageWidth, containerHeight / imageHeight)
  const width = imageWidth * scale
  const height = imageHeight * scale

  return { height, left: (containerWidth - width) / 2, top: (containerHeight - height) / 2, width }
}

/**
 * Places the floating color square slightly above-left of the finger (a
 * right-handed default: the square's bottom-right corner anchors near it).
 * Each edge is handled independently: at the top edge the square flips below
 * the finger, at the left edge it flips to the right. The result is clamped so
 * the square never leaves the visible viewport (the whole screen, not the
 * contain frame — a zoomed image can fill the screen far beyond it).
 * @param fingerX - Finger x on screen.
 * @param fingerY - Finger y on screen.
 * @param squareWidth - Floating square width.
 * @param squareHeight - Floating square height.
 * @param viewportWidth - Screen width.
 * @param viewportHeight - Screen height.
 * @param gap - Distance kept between the finger and the square.
 */
export const squareOriginFor = (
  fingerX: number,
  fingerY: number,
  squareWidth: number,
  squareHeight: number,
  viewportWidth: number,
  viewportHeight: number,
  gap = 12,
): SquareOrigin => {
  'worklet'

  const defaultLeft = fingerX - squareWidth - gap
  const defaultTop = fingerY - squareHeight - gap
  const left = defaultLeft < 0 ? fingerX + gap : defaultLeft
  const top = defaultTop < 0 ? fingerY + gap : defaultTop

  return {
    left: Math.min(Math.max(left, 0), Math.max(0, viewportWidth - squareWidth)),
    top: Math.min(Math.max(top, 0), Math.max(0, viewportHeight - squareHeight)),
  }
}

/**
 * Checks whether a point lies inside a rectangle. Used by the sampling gesture
 * to decide when the confirm button must dodge the finger.
 * @param x - Point x.
 * @param y - Point y.
 * @param rect - Rectangle to test.
 */
export const pointInRect = (x: number, y: number, rect: Rect): boolean => {
  'worklet'

  return (
    x >= rect.left && x <= rect.left + rect.width && y >= rect.top && y <= rect.top + rect.height
  )
}

/**
 * Home bounds of the two-button sampling island in screen coordinates.
 * @param screenWidth - Overlay width.
 * @param top - Island top edge (safe area plus margin).
 */
export const samplingIslandRect = (screenWidth: number, top: number): Rect => ({
  height: SAMPLING_BUTTON_SIZE,
  left: screenWidth - SAMPLING_MARGIN - SAMPLING_ISLAND_WIDTH,
  top,
  width: SAMPLING_ISLAND_WIDTH,
})

/**
 * Horizontal travel that moves the whole sampling island from its top-right
 * home to the left margin.
 * @param screenWidth - Overlay width.
 */
export const samplingDodgeDistanceFor = (screenWidth: number): number =>
  Math.max(0, screenWidth - 2 * SAMPLING_MARGIN - SAMPLING_ISLAND_WIDTH)
