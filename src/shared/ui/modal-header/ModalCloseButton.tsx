import Ionicons from '@expo/vector-icons/Ionicons'
import { type StyleProp, StyleSheet, type ViewStyle } from 'react-native'
import { IconButton } from '../icon-button'
import { useTheme } from '../theme/ThemeContext/useTheme'
import {
  useTvModalFocusDismissFocusable,
  useTvModalFocusRole,
} from '../tv-modal-focus/tvModalFocusContext'

const CLOSE_LABEL = 'Закрыть'
const ICON_SIZE = 24

// Warm the icon font once: the lazily loaded glyph would otherwise leave the
// first modal's close X blank for a frame while the font resolves.
void Ionicons?.loadFont?.()?.catch(() => undefined)

/**
 * The close X shared by every modal: an icon button labelled «Закрыть» that
 * closes the dialog like Escape/cancel. It registers in the enclosing TV modal
 * as the `dismiss` node and the scope keeps it out of the initial-focus walk,
 * so the X never steals the autofocus from the content or the confirm action.
 * @param root0 - Button props.
 * @param root0.disabled - Renders the X disabled (a busy dialog cannot close).
 * @param root0.onPress - Close handler (same path as Escape/cancel).
 * @param root0.style - Optional position style (corner-placed close on raw modals).
 */
export const ModalCloseButton = ({
  disabled = false,
  onPress,
  style,
}: {
  disabled?: boolean
  onPress: () => void
  style?: StyleProp<ViewStyle>
}) => {
  const { currentTheme } = useTheme()
  const isDismissFocusable = useTvModalFocusDismissFocusable()
  const setCloseRef = useTvModalFocusRole('dismiss')

  return (
    <IconButton
      ref={setCloseRef}
      onPress={onPress}
      disabled={disabled}
      focusable={isDismissFocusable}
      accessibilityLabel={CLOSE_LABEL}
      style={[style, disabled && styles.disabled]}
      Icon={<Ionicons name='close' size={ICON_SIZE} color={currentTheme.text} />}
    />
  )
}

const styles = StyleSheet.create({
  disabled: { opacity: 0.4 },
})
