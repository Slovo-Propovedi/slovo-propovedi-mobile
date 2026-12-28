const MIN_THUMB_HEIGHT = 24

interface ListScrollbarThumbInput {
  contentHeight: number
  inverted?: boolean
  scrollY: number
  viewportHeight: number
}

/** Geometry of the custom list scrollbar thumb, relative to its track. */
interface ListScrollbarThumbStyle {
  height: number
  opacity: number
  translateY: number
}

/**
 * Thumb geometry of the player's custom white list scrollbar. The thumb spans
 * the viewport/content ratio and follows the scroll ratio; the inverted history
 * list rests at its bottom anchor (scroll 0) and travels upward with scroll.
 * Worklet-safe: read directly from the thumb's animated style.
 * @param input - Measured list metrics, live offset and the inverted flag.
 */
export const getListScrollbarThumbStyle = (
  input: ListScrollbarThumbInput,
): ListScrollbarThumbStyle => {
  'worklet'
  const { contentHeight, viewportHeight } = input
  if (viewportHeight <= 0 || contentHeight <= viewportHeight)
    return { height: 0, opacity: 0, translateY: 0 }

  const thumbHeight = Math.min(
    viewportHeight,
    Math.max(MIN_THUMB_HEIGHT, (viewportHeight / contentHeight) * viewportHeight),
  )
  const maxScroll = contentHeight - viewportHeight
  const progress = Math.min(Math.max(input.scrollY / maxScroll, 0), 1)
  const travel = viewportHeight - thumbHeight
  const position = (input.inverted === true ? 1 - progress : progress) * travel

  return { height: thumbHeight, opacity: 1, translateY: position }
}
