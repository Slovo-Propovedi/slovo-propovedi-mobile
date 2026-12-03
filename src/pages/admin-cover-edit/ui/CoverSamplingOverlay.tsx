import { Image } from 'expo-image'
import { useRef, useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { useSharedValue } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { type PixelPoint, type SamplingBuffer } from '../lib/samplingBuffer'
import { containRect, SAMPLING_MARGIN, samplingIslandRect } from '../lib/samplingGeometry'
import { EyedropperLayer } from './EyedropperLayer'
import { FullscreenOverlay } from './FullscreenOverlay'
import { SamplingIsland } from './SamplingIsland'

const IMAGE_LABEL = 'Обложка'

// Fullscreen eyedropper: the cover fills the screen, sampling happens on the
// enlarged image, and a glass island commits the shown color only once the user
// has sampled one (finger release never commits or closes).
export const CoverSamplingOverlay = ({
  buffer,
  initialColor,
  onClose,
  onConfirm,
  sample,
  uri,
}: {
  buffer: SamplingBuffer
  initialColor: string
  onClose: () => void
  onConfirm: (color: string) => void
  sample: (pixel: PixelPoint) => Promise<null | string>
  uri: string
}) => {
  const { top } = useSafeAreaInsets()
  const [screen, setScreen] = useState({ height: 0, width: 0 })
  const [hasColor, setHasColor] = useState(false)
  const dodge = useSharedValue(0)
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
            style={{
              height: rect.height,
              left: rect.left,
              position: 'absolute',
              top: rect.top,
              width: rect.width,
            }}
          >
            <Image
              source={{ uri }}
              contentFit='fill'
              style={StyleSheet.absoluteFill}
              accessibilityLabel={IMAGE_LABEL}
            />
            <EyedropperLayer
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
      </View>
    </FullscreenOverlay>
  )
}
