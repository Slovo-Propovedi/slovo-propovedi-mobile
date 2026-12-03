import Ionicons from '@expo/vector-icons/Ionicons'
import { Text, View } from 'react-native'
import { GlassIsland, IconButton } from 'shared/ui'
import { useTheme } from 'shared/ui/theme'
import { formatZoom, ZOOM_STEPS, zoomIslandLeft } from '../lib/samplingZoom'
import { samplingStyles } from './samplingStyles'

const ZOOM_OUT_LABEL = 'Уменьшить'
const ZOOM_IN_LABEL = 'Увеличить'
const ICON_SIZE = 22

/**
 * Bottom-centre zoom island of the sampling overlay: [−] scale [+]. The top-right
 * sampling island never shares this position, so the two can stay static and
 * apart. Stays fixed (no finger dodge) as requested; the floating colour square
 * keeps its own edge flips if the finger drags near it.
 * @param props - Current step and step handler.
 * @param props.onStep - Moves one step through {@link ZOOM_STEPS}.
 * @param props.screenWidth - Overlay width, used to centre the capsule.
 * @param props.stepIndex - Current index in {@link ZOOM_STEPS}.
 * @param props.bottom - Distance from the overlay's bottom edge.
 */
export const SamplingZoomIsland = ({
  bottom,
  onStep,
  screenWidth,
  stepIndex,
}: {
  bottom: number
  onStep: (direction: -1 | 1) => void
  screenWidth: number
  stepIndex: number
}) => {
  const { currentTheme, isLight } = useTheme()
  const isMin = stepIndex === 0
  const isMax = stepIndex === ZOOM_STEPS.length - 1

  return (
    <View style={[samplingStyles.islandHost, { bottom, left: zoomIslandLeft(screenWidth) }]}>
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
              color={isMin ? currentTheme.textMuted : currentTheme.onPrimary}
            />
          }
        />
        <View style={samplingStyles.zoomLabelSlot}>
          <Text style={[samplingStyles.zoomLabel, { color: currentTheme.onPrimary }]}>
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
              color={isMax ? currentTheme.textMuted : currentTheme.onPrimary}
            />
          }
        />
      </GlassIsland>
    </View>
  )
}
