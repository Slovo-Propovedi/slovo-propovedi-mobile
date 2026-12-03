import Ionicons from '@expo/vector-icons/Ionicons'
import { Image } from 'expo-image'
import { useRef, useState } from 'react'
import { StyleSheet, View } from 'react-native'
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { GlassIsland } from 'shared/ui'
import { useTheme } from 'shared/ui/theme'
import { type PixelPoint, type SamplingBuffer } from '../lib/samplingBuffer'
import {
  CHECKMARK_MARGIN,
  CHECKMARK_SIZE,
  containRect,
  dodgeDistanceFor,
  type Rect,
} from '../lib/samplingGeometry'
import { EyedropperLayer } from './EyedropperLayer'
import { FullscreenOverlay } from './FullscreenOverlay'
import { samplingStyles } from './samplingStyles'

const CONFIRM_LABEL = 'Подтвердить цвет'
const IMAGE_LABEL = 'Обложка'

// Fullscreen eyedropper: the cover fills the screen, sampling happens on the
// enlarged image, and a glass checkmark commits the shown color only when the
// user taps it (finger release never commits or closes).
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
  const { currentTheme, isLight } = useTheme()
  const { top } = useSafeAreaInsets()
  const [screen, setScreen] = useState({ height: 0, width: 0 })
  const dodge = useSharedValue(0)
  const colorRef = useRef(initialColor)

  const rect = containRect(screen.width, screen.height, buffer.sourceWidth, buffer.sourceHeight)
  const homeTop = top + CHECKMARK_MARGIN
  const homeRect: Rect = {
    height: CHECKMARK_SIZE,
    left: screen.width - CHECKMARK_MARGIN - CHECKMARK_SIZE,
    top: homeTop,
    width: CHECKMARK_SIZE,
  }
  const dodgeDistance = dodgeDistanceFor(screen.width, CHECKMARK_MARGIN, CHECKMARK_SIZE)
  const confirmStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: -dodge.value * dodgeDistance }],
  }))

  const handleConfirm = () => {
    onConfirm(colorRef.current)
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
              imageOffsetY={rect.top}
              checkmarkHome={homeRect}
              imageOffsetX={rect.left}
              containerWidth={rect.width}
              initialColor={initialColor}
              containerHeight={rect.height}
              onColorChange={color => {
                colorRef.current = color
              }}
            />
          </View>
        ) : null}
        <Animated.View
          style={[samplingStyles.confirmHost, { left: homeRect.left, top: homeTop }, confirmStyle]}
        >
          <GlassIsland
            isLight={isLight}
            onPress={handleConfirm}
            accessibilityLabel={CONFIRM_LABEL}
            hostStyle={samplingStyles.confirmButton}
          >
            <Ionicons size={28} name='checkmark' color={currentTheme.onPrimary} />
          </GlassIsland>
        </Animated.View>
      </View>
    </FullscreenOverlay>
  )
}
