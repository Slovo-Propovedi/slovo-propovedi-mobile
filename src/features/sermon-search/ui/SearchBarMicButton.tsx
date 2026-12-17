import { Ionicons } from '@expo/vector-icons'
import { forwardRef } from 'react'
import { Platform, type ViewInstance } from 'react-native'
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
 * assistive tech off Android, yet stays focusable and tappable: the press
 * handler shows an info dialog explaining why instead of starting recognition.
 * On Android it deliberately keeps both the RN `disabled` prop and
 * `accessibilityState.disabled` off — RN maps either to native
 * `setEnabled(false)`, dropping the button out of the D-pad focus chain — so the
 * explanation stays reachable with a visible focus ring.
 * @param root0 - Component props.
 * @param root0.focusable - Whether the mic may take keyboard focus; a hidden field's mic must not.
 * @param root0.isListening - Whether voice recognition is currently active.
 * @param root0.isUnavailable - Whether speech recognition cannot run here.
 * @param root0.nextFocusLeft - Explicit D-pad Left target (the search field tag).
 * @param root0.onPress - Starts voice recognition or explains its unavailability.
 */
export const SearchBarMicButton = forwardRef<
  ViewInstance,
  {
    focusable?: boolean
    isListening: boolean
    isUnavailable?: boolean
    nextFocusDown?: number
    nextFocusLeft?: number
    onPress: () => void
  }
>(
  (
    { focusable, isListening, isUnavailable = false, nextFocusDown, nextFocusLeft, onPress },
    ref,
  ) => {
    const { currentTheme } = useTheme()
    const iconColor = isListening
      ? currentTheme.primary
      : isUnavailable
        ? currentTheme.textMuted
        : currentTheme.text

    return (
      <IconButton
        ref={ref}
        onPress={onPress}
        hitSlop={INDENTS.low}
        focusable={focusable}
        style={styles.micButton}
        nextFocusDown={nextFocusDown}
        nextFocusLeft={nextFocusLeft}
        accessibilityLabel={MIC_LABEL}
        tabIndex={focusable === false ? -1 : undefined}
        // Android maps accessibilityState.disabled to native setEnabled(false),
        // which drops the button out of the D-pad focus chain and hides its ring.
        // The muted glyph and the info dialog keep the unavailable state visible.
        accessibilityState={Platform.OS === 'android' ? undefined : { disabled: isUnavailable }}
        Icon={
          <Ionicons
            color={iconColor}
            size={MIC_ICON_SIZE}
            name={isListening ? 'mic' : 'mic-outline'}
          />
        }
      />
    )
  },
)
SearchBarMicButton.displayName = 'SearchBarMicButton'
