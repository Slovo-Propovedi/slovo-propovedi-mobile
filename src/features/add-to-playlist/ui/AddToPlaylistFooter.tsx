import { type ReactElement, type RefObject } from 'react'
import { Platform, StyleSheet, Text, View, type ViewInstance } from 'react-native'
import { useTvModalFocusRole, useTvModalFocusTag } from 'shared/ui'
import { PressableButton } from 'shared/ui/pressable-button'
import { FONT_SIZES, INDENTS, useTheme } from 'shared/ui/theme'

const CANCEL_LABEL = 'Отмена'
const SAVE_LABEL = 'Сохранить'

/**
 * Футер модалки добавления в плейлист: «Отмена» отбрасывает черновик, а
 * «Сохранить» применяет его и закрывает модалку. Сохранение недоступно, пока
 * черновик не изменён.
 * @param root0 - Пропсы футера.
 * @param root0.disabled - Сохранение недоступно (черновик не изменён).
 * @param root0.cancelButtonRef - Ref кнопки «Отмена» (web Tab-цикл).
 * @param root0.cancelKeyDown - Web Tab-цикл с кнопки «Отмена».
 * @param root0.onCancel - Отменить изменения и закрыть модалку.
 * @param root0.onSave - Применить черновик и закрыть модалку.
 * @param root0.renderSaveWrapper - Оборачивает кнопку «Сохранить» (например, в онбординг-цель).
 * @param root0.saveButtonRef - Ref кнопки «Сохранить» (web Tab-цикл).
 * @param root0.saveKeyDown - Web Tab-цикл с кнопки «Сохранить».
 */
export const AddToPlaylistFooter = ({
  cancelButtonRef,
  cancelKeyDown,
  disabled,
  onCancel,
  onSave,
  renderSaveWrapper,
  saveButtonRef,
  saveKeyDown,
}: {
  cancelButtonRef: RefObject<null | ViewInstance>
  cancelKeyDown?: (event: unknown) => void
  disabled: boolean
  onCancel: () => void
  onSave: () => void
  renderSaveWrapper?: (save: ReactElement) => ReactElement
  saveButtonRef: RefObject<null | ViewInstance>
  saveKeyDown?: (event: unknown) => void
}) => {
  const { currentTheme } = useTheme()
  const setCancelRef = useTvModalFocusRole('cancel', cancelButtonRef)
  const setSaveRef = useTvModalFocusRole('save', saveButtonRef)
  const plusTag = useTvModalFocusTag('primary')
  const saveTag = useTvModalFocusTag('save')
  const cancelTag = useTvModalFocusTag('cancel')
  const cancelRightTarget = disabled ? plusTag : (saveTag ?? plusTag)

  const saveButton = (
    <PressableButton
      ref={setSaveRef}
      onPress={onSave}
      disabled={disabled}
      style={styles.button}
      nextFocusRight={plusTag}
      nextFocusLeft={cancelTag}
      onKeyDown={Platform.OS === 'web' ? saveKeyDown : undefined}
    >
      <Text
        style={[styles.label, { color: disabled ? currentTheme.textMuted : currentTheme.primary }]}
      >
        {SAVE_LABEL}
      </Text>
    </PressableButton>
  )

  return (
    <View style={[styles.footer, { borderTopColor: currentTheme.skeleton }]}>
      <PressableButton
        ref={setCancelRef}
        onPress={onCancel}
        style={styles.button}
        nextFocusRight={cancelRightTarget}
        onKeyDown={Platform.OS === 'web' ? cancelKeyDown : undefined}
      >
        <Text style={[styles.label, { color: currentTheme.text }]}>{CANCEL_LABEL}</Text>
      </PressableButton>
      {renderSaveWrapper === undefined ? saveButton : renderSaveWrapper(saveButton)}
    </View>
  )
}

const styles = StyleSheet.create({
  button: {
    alignItems: 'center',
    flex: 1,
    padding: INDENTS.medium,
  },
  footer: {
    borderTopWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
  },
  label: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
  },
})
