import { StyleSheet, Text, View } from 'react-native'
import { useTvModalFocusRole } from 'shared/ui'
import { PressableButton } from 'shared/ui/pressable-button'
import { FONT_SIZES, INDENTS, useTheme } from 'shared/ui/theme'

const CONFIRM_TEXT = 'Заменить'
const CANCEL_TEXT = 'Отмена'

/**
 * Action row of the replace-playback dialog: «Отмена» and the primary-colored
 * «Заменить». Confirm registers as the modal's primary action so TV focus lands
 * on it instead of the cancel button.
 * @param root0 - Actions props.
 * @param root0.onCancel - Refuse the replacement.
 * @param root0.onConfirm - Confirm the replacement.
 */
export const ReplacePlaybackActions = ({
  onCancel,
  onConfirm,
}: {
  onCancel: () => void
  onConfirm: () => void
}) => {
  const { currentTheme } = useTheme()
  const setConfirmRef = useTvModalFocusRole('primary')

  return (
    <View style={[styles.actions, { borderTopColor: currentTheme.skeleton }]}>
      <PressableButton onPress={onCancel} style={styles.action}>
        <Text style={[styles.actionText, { color: currentTheme.text }]}>{CANCEL_TEXT}</Text>
      </PressableButton>
      <PressableButton
        ref={setConfirmRef}
        onPress={onConfirm}
        style={[styles.action, styles.confirm]}
      >
        <Text style={[styles.actionText, { color: currentTheme.primary }]}>{CONFIRM_TEXT}</Text>
      </PressableButton>
    </View>
  )
}

const styles = StyleSheet.create({
  action: {
    alignItems: 'center',
    flex: 1,
    padding: INDENTS.medium,
  },
  actions: {
    borderTopWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
  },
  actionText: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
  },
  confirm: {
    borderLeftColor: 'transparent',
    borderLeftWidth: StyleSheet.hairlineWidth,
  },
})
