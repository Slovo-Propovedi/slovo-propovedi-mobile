import Ionicons from '@expo/vector-icons/Ionicons'
import { StyleSheet, View } from 'react-native'
import { SaveButton } from 'shared/ui/form'
import { IconButton } from 'shared/ui/icon-button'
import { COLORS, useTheme } from 'shared/ui/theme'

const DELETE_LABEL = 'Удалить'
const ICON_SIZE = 24

// Действия шапки админ-формы: «Сохранить» и (если передан onDelete) красное
// «Удалить» в одном ряду. Удаление недоступно, пока идёт отправка формы.
export const HeaderFormActions = ({
  hasDelete,
  isDirty,
  isSubmitting,
  onDelete,
  onSave,
}: {
  hasDelete: boolean
  isDirty: boolean
  isSubmitting: boolean
  onDelete: () => void
  onSave: () => void
}) => {
  const { currentTheme } = useTheme()

  return (
    <View style={styles.row}>
      <SaveButton onPress={onSave} isDirty={isDirty} isSubmitting={isSubmitting} />
      {hasDelete ? (
        <IconButton
          onPress={onDelete}
          disabled={isSubmitting}
          accessibilityLabel={DELETE_LABEL}
          Icon={
            <Ionicons
              size={ICON_SIZE}
              name='trash-outline'
              color={isSubmitting ? currentTheme.textMuted : COLORS.error}
            />
          }
        />
      ) : null}
    </View>
  )
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
  },
})
