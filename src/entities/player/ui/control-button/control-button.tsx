import { Entypo } from '@expo/vector-icons'
import {
  type GestureResponderEvent,
  type OpaqueColorValue,
  type PressableProps,
  type StyleProp,
  StyleSheet,
  type ViewStyle,
} from 'react-native'
import { match } from 'ts-pattern'
import { type DpadFocusTarget } from 'shared/lib/tv'
import { IconButton } from 'shared/ui/icon-button'
import { COLORS } from 'shared/ui/theme/colors'
import { PlayerControlButtonType } from './control-button.types'
import { getControlLabel } from './getControlLabel'

export const PlayerControlButton = ({
  color,
  dpadFocus,
  hitSlop,
  isDisabled,
  onLongPress,
  onPress,
  onPressOut,
  size = 24,
  style,
  type,
}: {
  color?: OpaqueColorValue | string
  /** Native D-pad gate props of the control (focusable/nextFocus/ref). */
  dpadFocus?: DpadFocusTarget
  hitSlop?: PressableProps['hitSlop']
  isDisabled?: boolean | null
  onLongPress?: (event: GestureResponderEvent) => void
  onPress?: (event: GestureResponderEvent) => void
  onPressOut?: (event: GestureResponderEvent) => void
  size?: number
  style?: StyleProp<ViewStyle>
  type: PlayerControlButtonType
}) => {
  const { ref, ...focusProps } = dpadFocus ?? {}

  return (
    <IconButton
      ref={ref}
      {...focusProps}
      style={style}
      hitSlop={hitSlop}
      onPress={onPress}
      onPressOut={onPressOut}
      onLongPress={onLongPress}
      disabled={Boolean(isDisabled)}
      accessibilityLabel={getControlLabel(type)}
      Icon={
        <Entypo
          size={size}
          style={[
            styles.icon,
            color !== undefined ? { color } : null,
            isDisabled && styles.iconDisabled,
          ]}
          name={match(type)
            .with(PlayerControlButtonType.Next, () => 'controller-fast-forward' as const)
            .with(PlayerControlButtonType.Pause, () => 'controller-paus' as const)
            .with(PlayerControlButtonType.Play, () => 'controller-play' as const)
            .with(PlayerControlButtonType.Prev, () => 'controller-fast-backward' as const)
            .exhaustive()}
        />
      }
    />
  )
}

const styles = StyleSheet.create({
  icon: {
    color: COLORS.black,
  },
  iconDisabled: {
    color: COLORS.disabled,
  },
})
