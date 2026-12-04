import { useRef, useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { useSharedValue, withTiming } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { type PixelPoint, type SamplingBuffer, type SamplingMode } from '../lib/samplingBuffer'
import { containRect, SAMPLING_MARGIN, samplingIslandRect } from '../lib/samplingGeometry'
import { clampPan, stepZoomIndex, ZOOM_STEPS } from '../lib/samplingZoom'
import { FullscreenOverlay } from './FullscreenOverlay'
import { SamplingCanvas } from './SamplingCanvas'
import { SamplingIsland } from './SamplingIsland'
import { SamplingZoomIsland } from './SamplingZoomIsland'

const ZOOM_DURATION = 160

// Fullscreen eyedropper: the cover fills the screen, sampling happens on the
// enlarged image, and a glass island commits the shown color only once the user
// has sampled one (finger release never commits or closes). In strip mode the
// displayed image is the cover's bottom tenth, clipped to the contain rect; a
// bottom-centre zoom island scales the displayed image in both modes.
export const CoverSamplingOverlay = ({
  buffer,
  initialColor,
  mode,
  onClose,
  onConfirm,
  sample,
  uri,
}: {
  buffer: SamplingBuffer
  initialColor: string
  mode: SamplingMode
  onClose: () => void
  onConfirm: (color: string) => void
  sample: (pixel: PixelPoint) => Promise<null | string>
  uri: string
}) => {
  const { bottom, top } = useSafeAreaInsets()
  const [screen, setScreen] = useState({ height: 0, width: 0 })
  const [hasColor, setHasColor] = useState(false)
  const [zoomIndex, setZoomIndex] = useState(0)
  const dodge = useSharedValue(0)
  const panX = useSharedValue(0)
  const panY = useSharedValue(0)
  const zoom = useSharedValue(1)
  const colorRef = useRef(initialColor)

  const rect = containRect(screen.width, screen.height, buffer.sourceWidth, buffer.sourceHeight)
  const islandRect = samplingIslandRect(screen.width, top + SAMPLING_MARGIN)

  const showColor = (color: string) => {
    colorRef.current = color
    setHasColor(true)
  }

  const handleConfirm = () => {
    if (hasColor) onConfirm(colorRef.current)
  }

  const handleZoomStep = (direction: -1 | 1) => {
    const next = stepZoomIndex(zoomIndex, direction)
    if (next === zoomIndex) return

    const nextScale = ZOOM_STEPS[next]
    const clamped = clampPan({ x: panX.value, y: panY.value }, rect.width, rect.height, nextScale)

    setZoomIndex(next)
    // Clamp again once the scale settles: a scrollbar drag writing pan directly
    // cancels the animated reset, and at 1× the bars unmount — a stranded
    // offset would leave a blank strip with no way back until re-zoom.
    zoom.value = withTiming(nextScale, { duration: ZOOM_DURATION }, finished => {
      if (!finished) return

      const settled = clampPan({ x: panX.value, y: panY.value }, rect.width, rect.height, nextScale)

      panX.value = settled.x
      panY.value = settled.y
    })
    panX.value = withTiming(clamped.x, { duration: ZOOM_DURATION })
    panY.value = withTiming(clamped.y, { duration: ZOOM_DURATION })
  }

  return (
    <FullscreenOverlay visible onClose={onClose} showCloseButton={false}>
      <View
        pointerEvents='box-none'
        testID='sampling-surface'
        style={StyleSheet.absoluteFill}
        onLayout={event => setScreen(event.nativeEvent.layout)}
      >
        {rect.width > 0 ? (
          <SamplingCanvas
            uri={uri}
            rect={rect}
            mode={mode}
            zoom={zoom}
            panX={panX}
            panY={panY}
            dodge={dodge}
            buffer={buffer}
            sample={sample}
            islandHome={islandRect}
            onColorChange={showColor}
            scrollbars={zoomIndex > 0}
            initialColor={initialColor}
          />
        ) : null}
        <SamplingIsland
          dodge={dodge}
          onCancel={onClose}
          disabled={!hasColor}
          islandRect={islandRect}
          onConfirm={handleConfirm}
          screenWidth={screen.width}
        />
        <SamplingZoomIsland
          stepIndex={zoomIndex}
          onStep={handleZoomStep}
          screenWidth={screen.width}
          bottom={bottom + SAMPLING_MARGIN}
        />
      </View>
    </FullscreenOverlay>
  )
}
