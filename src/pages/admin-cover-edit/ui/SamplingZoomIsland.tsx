import Ionicons from '@expo/vector-icons/Ionicons'
import { Text, View } from 'react-native'
import Animated, { type SharedValue, useAnimatedStyle } from 'react-native-reanimated'
import { GlassIsland, IconButton } from 'shared/ui'
import { useTheme } from 'shared/ui/theme'
import { type Rect } from '../lib/samplingGeometry'
import { formatZoom, ZOOM_STEPS } from '../lib/samplingZoom'
import { samplingStyles } from './samplingStyles'

const ZOOM_OUT_LABEL = 'Уменьшить'
const ZOOM_IN_LABEL = 'Увеличить'
const ICON_SIZE = 22

/**
 * Bottom-centre zoom island of the sampling overlay: [−] scale [+]. Like the
 * top-right confirm/cancel island it dodges the finger: while the finger is
 * over it, the capsule slides horizontally toward the screen side with more
 * free space and returns home when the finger leaves. Its screen rect is also
 * the scrollbars' lower limit.
 * @param props - Current step, step handler and finger dodge offset.
 * @param props.dodge - Horizontal translateX in pixels from the dodge worklet.
 * @param props.islandRect - Screen bounds of the capsule at rest.
 * @param props.onStep - Moves one step through {@link ZOOM_STEPS}.
 * @param props.stepIndex - Current index in {@link ZOOM_STEPS}.
 */
export const SamplingZoomIsland = ({
  dodge,
  islandRect,
  onStep,
  stepIndex,
}: {
  dodge: SharedValue<number>
  islandRect: Rect
  onStep: (direction: -1 | 1) => void
  stepIndex: number
}) => {
  const { currentTheme, isLight } = useTheme()
  const isMin = stepIndex === 0
  const isMax = stepIndex === ZOOM_STEPS.length - 1
  const hostStyle = useAnimatedStyle(() => ({ transform: [{ translateX: dodge.value }] }))

  return (
    <Animated.View
      style={[samplingStyles.islandHost, { left: islandRect.left, top: islandRect.top }, hostStyle]}
    >
      <GlassIsland isLight={isLight} hostStyle={samplingStyles.zoomIsland}>
        <IconButton
          disabled={isMin}
          onPress={() => onStep(-1)}
          accessibilityLabel={ZOOM_OUT_LABEL}
          style={samplingStyles.islandButton}
          Icon={
            <Ionicons
              name='remove'
              size={ICON_SIZE}
              color={isMin ? currentTheme.textMuted : currentTheme.icon}
            />
          }
        />
        <View style={samplingStyles.zoomLabelSlot}>
          <Text style={[samplingStyles.zoomLabel, { color: currentTheme.text }]}>
            {formatZoom(ZOOM_STEPS[stepIndex])}
          </Text>
        </View>
        <IconButton
          disabled={isMax}
          onPress={() => onStep(1)}
          accessibilityLabel={ZOOM_IN_LABEL}
          style={samplingStyles.islandButton}
          Icon={
            <Ionicons
              name='add'
              size={ICON_SIZE}
              color={isMax ? currentTheme.textMuted : currentTheme.icon}
            />
          }
        />
      </GlassIsland>
    </Animated.View>
  )
}
