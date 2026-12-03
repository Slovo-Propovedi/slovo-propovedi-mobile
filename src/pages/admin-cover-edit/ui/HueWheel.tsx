import { StyleSheet, View } from 'react-native'
import { Gesture, GestureDetector } from 'react-native-gesture-handler'
import Svg, { Circle, Defs, Path, RadialGradient, Stop } from 'react-native-svg'
import { scheduleOnRN } from 'react-native-worklets'
import { hsvToHex, hueSaturationFromPoint } from '../lib/paletteColor'
import { PALETTE_WHEEL_SIZE, paletteStyles, WHEEL_THUMB_SIZE } from './paletteStyles'

const SECTOR_COUNT = 48
const SECTOR_DEGREES = 360 / SECTOR_COUNT
const CENTER = PALETTE_WHEEL_SIZE / 2
const THUMB_RADIUS = CENTER - WHEEL_THUMB_SIZE / 2

const polar = (angle: number) => {
  const radians = (angle * Math.PI) / 180

  return { x: CENTER + CENTER * Math.cos(radians), y: CENTER + CENTER * Math.sin(radians) }
}

const sectorPath = (start: number, end: number) => {
  const from = polar(start)
  const to = polar(end)

  return `M ${CENTER} ${CENTER} L ${from.x} ${from.y} A ${CENTER} ${CENTER} 0 0 1 ${to.x} ${to.y} Z`
}

const SECTORS = Array.from({ length: SECTOR_COUNT }, (_, index) => {
  const start = index * SECTOR_DEGREES

  return {
    fill: hsvToHex({ hue: start, saturation: 1, value: 1 }),
    path: sectorPath(start, start + SECTOR_DEGREES),
  }
})

const WHEEL_LABEL = 'Круг выбора оттенка'

// Standard HSV hue wheel: hue is the angle, saturation the distance from the
// center (white). Brightness is a separate slider below the wheel.
export const HueWheel = ({
  hue,
  onChange,
  saturation,
  value,
}: {
  hue: number
  onChange: (next: { hue: number; saturation: number }) => void
  saturation: number
  value: number
}) => {
  const pick = (x: number, y: number) => {
    onChange(hueSaturationFromPoint(x, y, PALETTE_WHEEL_SIZE))
  }

  const pan = Gesture.Pan()
    .minDistance(0)
    .onBegin(event => {
      'worklet'
      scheduleOnRN(pick, event.x, event.y)
    })
    .onUpdate(event => {
      'worklet'
      scheduleOnRN(pick, event.x, event.y)
    })

  const radians = (hue * Math.PI) / 180
  const thumbLeft = CENTER + Math.cos(radians) * saturation * THUMB_RADIUS - WHEEL_THUMB_SIZE / 2
  const thumbTop = CENTER + Math.sin(radians) * saturation * THUMB_RADIUS - WHEEL_THUMB_SIZE / 2

  return (
    <View style={paletteStyles.wheel} accessibilityLabel={WHEEL_LABEL}>
      <GestureDetector gesture={pan}>
        <View style={StyleSheet.absoluteFill}>
          <Svg
            width='100%'
            height='100%'
            viewBox={`0 0 ${PALETTE_WHEEL_SIZE} ${PALETTE_WHEEL_SIZE}`}
          >
            <Defs>
              <RadialGradient r='50%' cx='50%' cy='50%' id='hue-saturation'>
                <Stop offset='0' stopOpacity={1} stopColor='#ffffff' />
                <Stop offset='1' stopOpacity={0} stopColor='#ffffff' />
              </RadialGradient>
            </Defs>
            {SECTORS.map(sector => (
              <Path d={sector.path} key={sector.path} fill={sector.fill} />
            ))}
            <Circle r={CENTER} cx={CENTER} cy={CENTER} fill='url(#hue-saturation)' />
            <Circle r={CENTER} cx={CENTER} cy={CENTER} fill='#000000' opacity={1 - value} />
          </Svg>
        </View>
      </GestureDetector>
      <View
        pointerEvents='none'
        style={[paletteStyles.wheelThumb, { left: thumbLeft, top: thumbTop }]}
      />
    </View>
  )
}
