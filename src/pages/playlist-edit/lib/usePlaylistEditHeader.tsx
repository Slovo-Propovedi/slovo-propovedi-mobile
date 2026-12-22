import { Ionicons } from '@expo/vector-icons'
import { useNavigation } from 'expo-router'
import { useEffect, useMemo, useRef } from 'react'
import { OnboardingHelpRow } from 'features/onboarding'
import { IconButton } from 'shared/ui/icon-button'
import { COLORS, useTheme } from 'shared/ui/theme'

const SAVE_LABEL = 'Сохранить изменения'
const DELETE_LABEL = 'Удалить плейлист'
const ICON_SIZE = 22

/**
 * Правая часть шапки экрана редактирования плейлиста: галочка «Сохранить
 * изменения» и корзина «Удалить плейлист» (рядом, справа от «?»). Ставится через
 * `navigation.setOptions` (паттерн `usePlaylistHeaderChrome`), очищается на
 * размонтировании.
 *
 * Обработчики держим в ref: `save` меняет идентичность на каждое изменение
 * формы, и без ref `setOptions` вызывался бы на каждый ввод. `canSave` входит в
 * идентичность `headerRight` намеренно — иначе disabled-состояние галочки не
 * обновилось бы при появлении/сбросе изменений.
 * @param root0 - Параметры шапки.
 * @param root0.canSave - Доступно ли сохранение (есть изменения).
 * @param root0.onDelete - Запрос удаления плейлиста (с подтверждением).
 * @param root0.onSave - Обработчик сохранения.
 */
export const usePlaylistEditHeader = ({
  canSave,
  onDelete,
  onSave,
}: {
  canSave: boolean
  onDelete: () => void
  onSave: () => void
}) => {
  const navigation = useNavigation()
  const { currentTheme } = useTheme()
  const onSaveRef = useRef(onSave)
  const onDeleteRef = useRef(onDelete)

  useEffect(() => {
    onSaveRef.current = onSave
    onDeleteRef.current = onDelete
  })

  const headerRight = useMemo(
    () => () => (
      <OnboardingHelpRow tintColor={currentTheme.primary}>
        <IconButton
          disabled={!canSave}
          accessibilityLabel={SAVE_LABEL}
          onPress={() => onSaveRef.current()}
          Icon={<Ionicons size={ICON_SIZE} name='checkmark' color={currentTheme.primary} />}
        />
        <IconButton
          accessibilityLabel={DELETE_LABEL}
          onPress={() => onDeleteRef.current()}
          Icon={<Ionicons size={ICON_SIZE} name='trash-outline' color={COLORS.error} />}
        />
      </OnboardingHelpRow>
    ),
    [canSave, currentTheme.primary],
  )

  useEffect(() => {
    navigation.setOptions({ headerRight })
    return () => {
      navigation.setOptions({ headerRight: undefined })
    }
  }, [navigation, headerRight])
}
