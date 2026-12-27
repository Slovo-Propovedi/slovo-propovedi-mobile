import { Entypo } from '@expo/vector-icons'
import {
  type ColorValue,
  type GestureResponderEvent,
  type OpaqueColorValue,
  Platform,
  type PressableProps,
  type StyleProp,
  StyleSheet,
  Text,
  type ViewStyle,
} from 'react-native'
import Animated, { type AnimatedStyle } from 'react-native-reanimated'
import { match } from 'ts-pattern'
import { type DpadFocusTarget } from 'shared/lib/tv'
import { IconButton } from 'shared/ui/icon-button'
import { COLORS } from 'shared/ui/theme/colors'
import { PlayerControlButtonType } from './control-button.types'
import { getControlLabel } from './getControlLabel'

const AnimatedEntypo = Animated.createAnimatedComponent(Entypo)
const AnimatedText = Animated.createAnimatedComponent(Text)

export const PlayerControlButton = ({
  color,
  dpadFocus,
  hitSlop,
  iconColorStyle,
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
  /** Optional animated colour style used by the persistent transport. */
  iconColorStyle?: AnimatedStyle<{ color?: ColorValue }>
  isDisabled?: boolean | null
  onLongPress?: (event: GestureResponderEvent) => void
  onPress?: (event: GestureResponderEvent) => void
  onPressOut?: (event: GestureResponderEvent) => void
  size?: number
  style?: StyleProp<ViewStyle>
  type: PlayerControlButtonType
}) => {
  const { ref, ...focusProps } = dpadFocus ?? {}
  const isWeb = Platform.OS === 'web'
  const iconName = match(type)
    .with(PlayerControlButtonType.Next, () => 'controller-fast-forward' as const)
    .with(PlayerControlButtonType.Pause, () => 'controller-paus' as const)
    .with(PlayerControlButtonType.Play, () => 'controller-play' as const)
    .with(PlayerControlButtonType.Prev, () => 'controller-fast-backward' as const)
    .exhaustive()
  // Web icons inherit the animated colour from a wrapper: @expo/vector-icons'
  // Icon.setNativeProps delegates to an inner view that has no setNativeProps
  // on react-native-web, so Reanimated must never animate the icon itself.
  const usesWebColorWrapper = isWeb && iconColorStyle !== undefined && !isDisabled
  const staticIconStyle = [
    styles.icon,
    color !== undefined ? { color } : null,
    isDisabled && styles.iconDisabled,
  ]
  const icon = usesWebColorWrapper ? (
    <AnimatedText style={iconColorStyle}>
      <Entypo size={size} color='inherit' name={iconName} />
    </AnimatedText>
  ) : isWeb ? (
    <Entypo size={size} name={iconName} style={staticIconStyle} />
  ) : (
    <AnimatedEntypo
      size={size}
      name={iconName}
      style={[
        styles.icon,
        color !== undefined ? { color } : null,
        iconColorStyle,
        isDisabled && styles.iconDisabled,
      ]}
    />
  )

  return (
    <IconButton
      ref={ref}
      {...focusProps}
      Icon={icon}
      style={style}
      hitSlop={hitSlop}
      onPress={onPress}
      onPressOut={onPressOut}
      onLongPress={onLongPress}
      disabled={Boolean(isDisabled)}
      accessibilityLabel={getControlLabel(type)}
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
