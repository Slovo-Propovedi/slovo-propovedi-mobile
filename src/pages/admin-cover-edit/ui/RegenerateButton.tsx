import Ionicons from '@expo/vector-icons/Ionicons'
import { ActivityIndicator } from 'react-native'
import { IconButton } from 'shared/ui'
import { useTheme } from 'shared/ui/theme'
import { styles } from './styles'

const ICON_SIZE = 22

/**
 * Per-field regenerate control: the circular-arrows icon asks the server to
 * recompute one value (a colour row or the blurhash) without persisting it.
 * Only its own field spins, so the three buttons stay independent.
 * @param props - Accessible name, busy state and handler.
 * @param props.accessibilityLabel - What this button regenerates.
 * @param props.isBusy - Replaces the icon with a spinner and disables the tap.
 * @param props.onPress - Requests the field regeneration.
 */
export const RegenerateButton = ({
  accessibilityLabel,
  isBusy,
  onPress,
}: {
  accessibilityLabel: string
  isBusy: boolean
  onPress: () => void
}) => {
  const { currentTheme } = useTheme()

  return (
    <IconButton
      disabled={isBusy}
      onPress={onPress}
      style={styles.eyedropperButton}
      accessibilityLabel={accessibilityLabel}
      Icon={
        isBusy ? (
          <ActivityIndicator color={currentTheme.primary} />
        ) : (
          <Ionicons name='sync' size={ICON_SIZE} color={currentTheme.textMuted} />
        )
      }
    />
  )
}
