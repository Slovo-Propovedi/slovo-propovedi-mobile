import { useState } from 'react'
import { type SharedValue, useSharedValue, withTiming } from 'react-native-reanimated'
import { type Rect } from './samplingGeometry'
import { clampPan, stepZoomIndex, ZOOM_STEPS } from './samplingZoom'

const ZOOM_DURATION = 160

interface SamplingZoomControl {
  panX: SharedValue<number>
  panY: SharedValue<number>
  step: (direction: -1 | 1) => void
  zoom: SharedValue<number>
  zoomIndex: number
  zoomScale: number
}

interface ScreenSize {
  height: number
  width: number
}

/**
 * Zoom state of the fullscreen sampling overlay: the step index plus the shared
 * scale and pan. Pan limits use the whole screen as the viewport, so a zoomed
 * image can travel far past its 1× contain frame; every step change animates the
 * scale and re-clamps, then clamps once more when the animation settles (a
 * scrollbar drag writing pan mid-animation would otherwise strand an offset).
 * @param params - Current contain frame and screen size.
 * @param params.content - Unscaled contain frame.
 * @param params.screen - Screen size.
 */
export const useSamplingZoomControl = ({
  content,
  screen,
}: {
  content: Rect
  screen: ScreenSize
}): SamplingZoomControl => {
  const [zoomIndex, setZoomIndex] = useState(0)
  const panX = useSharedValue(0)
  const panY = useSharedValue(0)
  const zoom = useSharedValue(1)

  const step = (direction: -1 | 1) => {
    const next = stepZoomIndex(zoomIndex, direction)
    if (next === zoomIndex) return

    const nextScale = ZOOM_STEPS[next]
    const clampToScreen = (pan: { x: number; y: number }) =>
      clampPan(pan, content.width, content.height, screen.width, screen.height, nextScale)
    const clamped = clampToScreen({ x: panX.value, y: panY.value })

    setZoomIndex(next)
    zoom.value = withTiming(nextScale, { duration: ZOOM_DURATION }, finished => {
      if (!finished) return

      const settled = clampToScreen({ x: panX.value, y: panY.value })

      panX.value = settled.x
      panY.value = settled.y
    })
    panX.value = withTiming(clamped.x, { duration: ZOOM_DURATION })
    panY.value = withTiming(clamped.y, { duration: ZOOM_DURATION })
  }

  return { panX, panY, step, zoom, zoomIndex, zoomScale: ZOOM_STEPS[zoomIndex] }
}
