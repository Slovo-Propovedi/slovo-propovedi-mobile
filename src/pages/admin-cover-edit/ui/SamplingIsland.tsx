import Ionicons from '@expo/vector-icons/Ionicons'
import Animated, { type SharedValue, useAnimatedStyle } from 'react-native-reanimated'
import { GlassIsland, IconButton } from 'shared/ui'
import { useTheme } from 'shared/ui/theme'
import { type Rect, samplingDodgeDistanceFor } from '../lib/samplingGeometry'
import { samplingStyles } from './samplingStyles'

const CANCEL_LABEL = 'Отмена'
const CONFIRM_LABEL = 'Подтвердить цвет'
const ICON_SIZE = 28

/**
 * The floating top-right sampling island: one glass capsule with the cancel
 * button (always active) and the confirm button (enabled only once a color has
 * been sampled). The whole capsule, not a single button, slides left when the
 * finger is over it.
 * @param props - Island state and handlers.
 * @param props.disabled - Disables confirm until a color exists.
 * @param props.dodge - 0 when home, 1 when the finger is over the island.
 * @param props.islandRect - Home bounds of the capsule in screen coordinates.
 * @param props.onCancel - Closes the overlay without committing.
 * @param props.onConfirm - Commits the shown color.
 * @param props.screenWidth - Overlay width, driving the dodge distance.
 */
export const SamplingIsland = ({
  disabled,
  dodge,
  islandRect,
  onCancel,
  onConfirm,
  screenWidth,
}: {
  disabled: boolean
  dodge: SharedValue<number>
  islandRect: Rect
  onCancel: () => void
  onConfirm: () => void
  screenWidth: number
}) => {
  const { currentTheme, isLight } = useTheme()
  const dodgeDistance = samplingDodgeDistanceFor(screenWidth)
  const hostStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: -dodge.value * dodgeDistance }],
  }))

  return (
    <Animated.View
      style={[samplingStyles.islandHost, { left: islandRect.left, top: islandRect.top }, hostStyle]}
    >
      <GlassIsland isLight={isLight} hostStyle={samplingStyles.island}>
        <IconButton
          onPress={onCancel}
          accessibilityLabel={CANCEL_LABEL}
          style={samplingStyles.islandButton}
          Icon={<Ionicons name='close' size={ICON_SIZE} color={currentTheme.onPrimary} />}
        />
        <IconButton
          disabled={disabled}
          onPress={onConfirm}
          accessibilityLabel={CONFIRM_LABEL}
          style={samplingStyles.islandButton}
          Icon={
            <Ionicons
              name='checkmark'
              size={ICON_SIZE}
              color={disabled ? currentTheme.textMuted : currentTheme.onPrimary}
            />
          }
        />
      </GlassIsland>
    </Animated.View>
  )
}
