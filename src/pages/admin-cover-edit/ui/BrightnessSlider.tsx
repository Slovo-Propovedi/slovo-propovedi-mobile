import { LinearGradient } from 'expo-linear-gradient'
import { useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { Gesture, GestureDetector } from 'react-native-gesture-handler'
import { scheduleOnRN } from 'react-native-worklets'
import { brightnessFromOffset } from '../lib/paletteColor'
import { paletteStyles, SLIDER_THUMB_SIZE } from './paletteStyles'

const BRIGHTNESS_LABEL = 'Яркость'
const BLACK = '#000000'

export const BrightnessSlider = ({
  color,
  onChange,
  value,
}: {
  color: string
  onChange: (value: number) => void
  value: number
}) => {
  const [width, setWidth] = useState(0)

  const pick = (x: number) => {
    onChange(brightnessFromOffset(x, width))
  }

  const pan = Gesture.Pan()
    .minDistance(0)
    .onBegin(event => {
      'worklet'
      scheduleOnRN(pick, event.x)
    })
    .onUpdate(event => {
      'worklet'
      scheduleOnRN(pick, event.x)
    })

  const thumbLeft = width > 0 ? value * (width - SLIDER_THUMB_SIZE) : 0

  return (
    <View
      style={paletteStyles.brightnessWrap}
      accessibilityLabel={BRIGHTNESS_LABEL}
      onLayout={event => setWidth(event.nativeEvent.layout.width)}
    >
      <GestureDetector gesture={pan}>
        <View style={paletteStyles.brightnessTrack}>
          <LinearGradient
            end={{ x: 1, y: 0.5 }}
            colors={[color, BLACK]}
            start={{ x: 0, y: 0.5 }}
            style={StyleSheet.absoluteFill}
          />
        </View>
      </GestureDetector>
      <View pointerEvents='none' style={[paletteStyles.sliderThumb, { left: thumbLeft }]} />
    </View>
  )
}
