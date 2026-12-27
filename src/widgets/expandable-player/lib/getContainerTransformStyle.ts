import { getIsWideLayoutSync } from 'shared/ui/layout'
import { getMiniPlayerGeometry } from './getMiniPlayerGeometry'
import { type MiniPlayerGeometry } from './getMiniPlayerGeometry.types'

export type ContainerTransform = [
  { translateX: number },
  { translateY: number },
  { scaleX: number },
  { scaleY: number },
]

export interface ContainerTransformChannels {
  barProgress: { value: number }
  contentWidthShared: { value: number }
  forceWide: boolean
  fullScreenHeightShared: { value: number }
  screenWidthShared: { value: number }
  tabBarHeightShared: { value: number }
  wideBottomInsetShared: { value: number }
}

interface ContainerRestRect {
  height: number
  left: number
  radius: number
  top: number
  width: number
}

const getRestRectFromGeometry = (geometry: MiniPlayerGeometry): ContainerRestRect => {
  'worklet'
  return {
    height: geometry.height,
    left: geometry.left,
    radius: geometry.radius,
    top: geometry.top,
    width: geometry.width,
  }
}

export const getContainerRestRect = (channels: ContainerTransformChannels): ContainerRestRect => {
  'worklet'
  const screenWidth = channels.screenWidthShared.value
  const fullScreenHeight = channels.fullScreenHeightShared.value
  const isWideLayout = getIsWideLayoutSync(screenWidth, fullScreenHeight, channels.forceWide)
  return getRestRectFromGeometry(
    getMiniPlayerGeometry({
      barProgress: isWideLayout ? 0 : channels.barProgress.value,
      contentWidth: channels.contentWidthShared.value,
      fullScreenHeight,
      isWideLayout,
      screenWidth,
      tabBarHeight: channels.tabBarHeightShared.value,
      wideBottomInset: channels.wideBottomInsetShared.value,
    }),
  )
}

/**
 * Collapse drag travel: the sheet-top distance from the fullscreen top (0) to
 * the collapsed pill top. The collapse pan normalizes the finger travel by this
 * span so the sheet top tracks the finger one-to-one, because the transform
 * maps the top to `rest.top * (1 - progress)`.
 * @param channels - Pre-paint window geometry channels.
 */
export const getContainerCollapseTravel = (channels: ContainerTransformChannels): number => {
  'worklet'
  return getContainerRestRect(channels).top
}

/**
 * Transform of the container's static fullscreen box (transform origin:
 * top-left) over the expand/collapse flight. It maps the fullscreen-size layout
 * box onto the interpolated rest rect: the translate moves the box's top-left
 * corner and the per-axis scale shrinks it to the pill. Linear in the clamped
 * progress — no easing lives here. Progress 1 is the exact identity transform.
 * Worklet-safe: called directly from the container's animated style.
 * @param progress - Expand/collapse progress (0 = mini pill, 1 = fullscreen).
 * @param channels - Pre-paint window geometry channels.
 */
export const getContainerTransformStyle = (
  progress: number,
  channels: ContainerTransformChannels,
): ContainerTransform => {
  'worklet'
  const screenWidth = channels.screenWidthShared.value
  const fullScreenHeight = channels.fullScreenHeightShared.value
  const rest = getContainerRestRect(channels)
  const expand = Math.min(Math.max(progress, 0), 1)
  const restScaleX = rest.width / screenWidth
  const restScaleY = rest.height / fullScreenHeight

  return [
    { translateX: rest.left * (1 - expand) },
    { translateY: rest.top * (1 - expand) },
    // 1 + (rest - 1) * (1 - p) is the same line as rest + (1 - rest) * p but
    // lands on an exact 1 at p = 1.
    { scaleX: 1 + (restScaleX - 1) * (1 - expand) },
    { scaleY: 1 + (restScaleY - 1) * (1 - expand) },
  ]
}
