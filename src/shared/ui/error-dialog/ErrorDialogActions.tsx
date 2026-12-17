import { StyleSheet, View } from 'react-native'
import { Button } from '../button'
import { useTheme } from '../theme/ThemeContext/useTheme'
import { INDENTS, RADIUSES } from '../theme/themed'
import { useTvModalFocusRole } from '../tv-modal-focus/tvModalFocusContext'

const COPY_LABEL = '📋 Копировать'
const COPIED_LABEL = '✓ Скопировано'
const CLOSE_LABEL = 'Закрыть'

/**
 * Button row of the error dialog: copy (gray) and close (primary-filled). The
 * close button registers as the modal's primary action so the TV focus scope
 * autofocuses it and its contrast ring stays visible on the fill.
 * @param root0 - Actions props.
 * @param root0.copied - Whether the copy action just succeeded.
 * @param root0.onCopy - Copy the error text.
 * @param root0.onDismiss - Close the dialog.
 */
export const ErrorDialogActions = ({
  copied,
  onCopy,
  onDismiss,
}: {
  copied: boolean
  onCopy: () => void
  onDismiss: () => void
}) => {
  const { currentTheme } = useTheme()
  const setCloseRef = useTvModalFocusRole('primary')

  return (
    <View style={styles.buttonContainer}>
      <Button
        onPress={onCopy}
        title={copied ? COPIED_LABEL : COPY_LABEL}
        titleStyle={{ color: currentTheme.onPrimary }}
        style={[styles.button, { backgroundColor: currentTheme.textMuted }]}
      />
      <Button
        ref={setCloseRef}
        title={CLOSE_LABEL}
        onPress={onDismiss}
        focusRingVariant='contrast'
        titleStyle={{ color: currentTheme.onPrimary }}
        style={[styles.button, { backgroundColor: currentTheme.primary }]}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  button: {
    borderRadius: RADIUSES.low,
  },
  buttonContainer: {
    flexShrink: 0,
    gap: INDENTS.low,
    width: '100%',
  },
})
