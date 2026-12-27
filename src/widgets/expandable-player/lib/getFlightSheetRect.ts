import { type ContainerTransformChannels, getContainerRestRect } from './getContainerTransformStyle'

/** Screen-space sheet rect (exact circular corners) at expand progress. */
export interface FlightSheetRect {
  borderRadius: number
  height: number
  left: number
  top: number
  width: number
}

/**
 * Screen-space rect of the moving sheet (the inverse of the container
 * transform): the legacy layout geometry with exact circular corners at every
 * progress. It drives the native layout+borderRadius flight surface — Android
 * `borderRadius` is a synchronous UI-thread prop, so no SVG view is redrawn or
 * re-rasterized per frame.
 * @param progress - Expand/collapse progress (0 = mini pill, 1 = fullscreen).
 * @param channels - Pre-paint window geometry channels.
 */
export const getFlightSheetRect = (
  progress: number,
  channels: ContainerTransformChannels,
): FlightSheetRect => {
  'worklet'
  const screenWidth = channels.screenWidthShared.value
  const fullScreenHeight = channels.fullScreenHeightShared.value
  const rest = getContainerRestRect(channels)
  const expand = Math.min(Math.max(progress, 0), 1)
  const collapse = 1 - expand

  return {
    borderRadius: rest.radius * collapse,
    height: rest.height + (fullScreenHeight - rest.height) * expand,
    left: rest.left * collapse,
    top: rest.top * collapse,
    width: rest.width + (screenWidth - rest.width) * expand,
  }
}
