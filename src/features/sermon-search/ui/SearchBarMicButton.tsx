import { Ionicons } from '@expo/vector-icons'
import { IconButton } from 'shared/ui/icon-button'
import { INDENTS, useTheme } from 'shared/ui/theme'
import { styles } from './SearchBar.styles'

const MIC_LABEL = 'Голосовой ввод'
const MIC_ICON_SIZE = 32

/**
 * The pill's voice-search affordance: idle mic outline, filled mic while the
 * recognizer is listening. Always rendered while the query is empty. When
 * speech recognition cannot run (iOS, browser without a backend, TV without a
 * recognizer) the mic is tinted as disabled and exposed as inactive to
 * assistive tech, yet stays focusable and tappable: the press handler shows an
 * info dialog explaining why instead of starting recognition. It deliberately
 * keeps the RN `disabled` prop off — a real disabled Pressable would drop out
 * of the D-pad/tab order and make that explanation unreachable.
 * @param root0 - Component props.
 * @param root0.focusable - Whether the mic may take keyboard focus; a hidden field's mic must not.
 * @param root0.isListening - Whether voice recognition is currently active.
 * @param root0.isUnavailable - Whether speech recognition cannot run here.
 * @param root0.onPress - Starts voice recognition or explains its unavailability.
 */
export const SearchBarMicButton = ({
  focusable,
  isListening,
  isUnavailable = false,
  onPress,
}: {
  focusable?: boolean
  isListening: boolean
  isUnavailable?: boolean
  onPress: () => void
}) => {
  const { currentTheme } = useTheme()
  const iconColor = isListening
    ? currentTheme.primary
    : isUnavailable
      ? currentTheme.textMuted
      : currentTheme.text

  return (
    <IconButton
      onPress={onPress}
      hitSlop={INDENTS.low}
      focusable={focusable}
      style={styles.micButton}
      accessibilityLabel={MIC_LABEL}
      tabIndex={focusable === false ? -1 : undefined}
      accessibilityState={{ disabled: isUnavailable }}
      Icon={
        <Ionicons
          color={iconColor}
          size={MIC_ICON_SIZE}
          name={isListening ? 'mic' : 'mic-outline'}
        />
      }
    />
  )
}
