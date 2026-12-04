import { useRef, useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { useSharedValue } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { type PixelPoint, type SamplingBuffer, type SamplingMode } from '../lib/samplingBuffer'
import { containRect, SAMPLING_MARGIN, samplingIslandRect } from '../lib/samplingGeometry'
import { zoomIslandRect } from '../lib/samplingZoom'
import { useSamplingZoomControl } from '../lib/useSamplingZoomControl'
import { FullscreenOverlay } from './FullscreenOverlay'
import { SamplingCanvas } from './SamplingCanvas'
import { SamplingIsland } from './SamplingIsland'
import { SamplingZoomIsland } from './SamplingZoomIsland'

// Fullscreen eyedropper: the cover fills the screen, sampling happens on the
// enlarged image, and a glass island commits the shown color only once the user
// has sampled one (finger release never commits or closes). The contain frame
// is only the 1× resting place: zoom scales it past its bounds and the screen is
// the viewport, so the enlarged cover can cover the whole screen. In strip mode
// the frame is the bottom strip band and keeps clipping the full image to it.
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
  const dodge = useSharedValue(0)
  const colorRef = useRef(initialColor)

  const rect = containRect(screen.width, screen.height, buffer.sourceWidth, buffer.sourceHeight)
  const islandRect = samplingIslandRect(screen.width, top + SAMPLING_MARGIN)
  const zoomRect = zoomIslandRect(screen.width, screen.height, bottom + SAMPLING_MARGIN)
  const { panX, panY, step, zoom, zoomIndex, zoomScale } = useSamplingZoomControl({
    content: rect,
    screen,
  })
  const zoomDodge = useSharedValue(0)

  const showColor = (color: string) => {
    colorRef.current = color
    setHasColor(true)
  }

  const handleConfirm = () => {
    if (hasColor) onConfirm(colorRef.current)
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
            zoomScale={zoomScale}
            islandHome={islandRect}
            zoomIslandRect={zoomRect}
            onColorChange={showColor}
            screenWidth={screen.width}
            scrollbars={zoomIndex > 0}
            zoomIslandDodge={zoomDodge}
            initialColor={initialColor}
            screenHeight={screen.height}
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
          onStep={step}
          dodge={zoomDodge}
          stepIndex={zoomIndex}
          islandRect={zoomRect}
        />
      </View>
    </FullscreenOverlay>
  )
}
