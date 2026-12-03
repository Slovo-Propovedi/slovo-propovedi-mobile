import { useRef, useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { useSharedValue, withTiming } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { type PixelPoint, type SamplingBuffer, type SamplingMode } from '../lib/samplingBuffer'
import { containRect, SAMPLING_MARGIN, samplingIslandRect } from '../lib/samplingGeometry'
import { stepZoomIndex, ZOOM_STEPS } from '../lib/samplingZoom'
import { EyedropperLayer } from './EyedropperLayer'
import { FullscreenOverlay } from './FullscreenOverlay'
import { SamplingImage } from './SamplingImage'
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

    setZoomIndex(next)
    zoom.value = withTiming(ZOOM_STEPS[next], { duration: ZOOM_DURATION })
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
          <View
            style={[
              styles.frame,
              { height: rect.height, left: rect.left, top: rect.top, width: rect.width },
            ]}
          >
            <SamplingImage uri={uri} mode={mode} zoom={zoom} buffer={buffer} width={rect.width} />
            <EyedropperLayer
              zoom={zoom}
              dodge={dodge}
              buffer={buffer}
              sample={sample}
              islandHome={islandRect}
              imageOffsetY={rect.top}
              imageOffsetX={rect.left}
              onColorChange={showColor}
              containerWidth={rect.width}
              initialColor={initialColor}
              containerHeight={rect.height}
            />
          </View>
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

const styles = StyleSheet.create({
  frame: { overflow: 'hidden', position: 'absolute' },
})
