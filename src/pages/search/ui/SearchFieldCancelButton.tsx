import { Ionicons } from '@expo/vector-icons'
import { StyleSheet } from 'react-native'
import { GlassSurface } from 'shared/ui'
import { PressableButton } from 'shared/ui/pressable-button'
import { MIN_TOUCH_TARGET, RADIUSES, useTheme } from 'shared/ui/theme'

const CANCEL_LABEL = 'Закрыть поиск'
const CLOSE_ICON_SIZE = 22

/**
 * The round glass circle beside the page search field. It stays mounted and
 * only fades its opacity/pointer gate with the field's focus, so hiding it never
 * shifts the row and a web press is never eaten by a blur-unmount.
 * @param root0 - Component props.
 * @param root0.isActive - Whether the field is focused and the button is live.
 * @param root0.onPress - Clearing handler owned by the field.
 */
export const SearchFieldCancelButton = ({
  isActive,
  onPress,
}: {
  isActive: boolean
  onPress: () => void
}) => {
  const { currentTheme, isLight } = useTheme()

  return (
    <PressableButton
      onPress={onPress}
      disabled={!isActive}
      accessibilityLabel={CANCEL_LABEL}
      pointerEvents={isActive ? 'auto' : 'none'}
      style={[styles.button, !isActive && styles.hidden]}
    >
      <GlassSurface isLight={isLight} radius={RADIUSES.round} />
      <Ionicons name='close' size={CLOSE_ICON_SIZE} color={currentTheme.textMuted} />
    </PressableButton>
  )
}

const styles = StyleSheet.create({
  button: {
    alignItems: 'center',
    height: MIN_TOUCH_TARGET,
    justifyContent: 'center',
    width: MIN_TOUCH_TARGET,
  },
  hidden: {
    opacity: 0,
  },
})
