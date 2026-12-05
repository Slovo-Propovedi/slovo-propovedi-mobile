import Ionicons from '@expo/vector-icons/Ionicons'
import { ActivityIndicator } from 'react-native'
import { IconButton } from 'shared/ui'
import { useTheme } from 'shared/ui/theme'
import { COLOR_ACTION_HIT_SLOP, styles } from './styles'

const ICON_SIZE = 22

/**
 * Per-field regenerate control: the circular-arrows icon asks the server to
 * recompute one value (a colour row or the blurhash) without persisting it.
 * Only its own field spins, so the three buttons stay independent.
 * @param props - Accessible name, busy/locked state and handler.
 * @param props.accessibilityLabel - What this button regenerates.
 * @param props.isBusy - Replaces the icon with a spinner and disables the tap.
 * @param props.isDisabled - Locks the button while fresh data is loading.
 * @param props.onPress - Requests the field regeneration.
 */
export const RegenerateButton = ({
  accessibilityLabel,
  isBusy,
  isDisabled = false,
  onPress,
}: {
  accessibilityLabel: string
  isBusy: boolean
  isDisabled?: boolean
  onPress: () => void
}) => {
  const { currentTheme } = useTheme()

  return (
    <IconButton
      onPress={onPress}
      disabled={isBusy || isDisabled}
      hitSlop={COLOR_ACTION_HIT_SLOP}
      style={styles.colorActionButton}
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
