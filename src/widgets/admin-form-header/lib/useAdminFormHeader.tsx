import Ionicons from '@expo/vector-icons/Ionicons'
import { type Href, router } from 'expo-router'
import { useCallback, useEffect, useMemo, useRef } from 'react'
import { type ColorValue } from 'react-native'
import { HeaderBackButton } from 'widgets/sub-screen-header-back'
import { IconButton } from 'shared/ui/icon-button'
import { useTheme } from 'shared/ui/theme'
import { HeaderFormActions } from '../ui/HeaderFormActions'

const EDIT_LABEL = 'Редактировать'

/**
 * Полные опции шапки экрана админ-формы: «назад» слева, заголовок по центру и
 * иконки справа — «Редактировать» (для деталей), «Сохранить» и, если передан
 * `onDelete`, «Удалить» (для форм). Экран задаёт их сам через `Stack.Screen`,
 * поэтому шапка не зависит от мержа опций с layout-стеком.
 *
 * Свежие обработчики и `editRoute` держим в ref (синхронизация в эффекте, не во
 * время рендера): кнопки всегда вызывают актуальный обработчик, а сами callbacks
 * не попадают в зависимости `useMemo`. Наличие `onSave`/`onDelete` отслеживают
 * стабильные boolean `hasSave`/`hasDelete` — только они и участвуют в
 * переключении «Сохранить/Изменить» и показе «Удалить». Иначе callers передают
 * свежую inline-стрелку, expo-router переустанавливал бы options каждый рендер и
 * уходил в «Maximum update depth exceeded».
 * @param options - Параметры шапки формы.
 * @param options.editRoute - Куда перейти по иконке «Редактировать» (для деталей).
 * @param options.fallbackRoute - Куда вернуться, если истории нет (web-reload).
 * @param options.isDirty - Есть ли в форме изменения (кнопка «Сохранить» активна).
 * @param options.isSubmitting - Идёт ли отправка формы (только для форм).
 * @param options.onDelete - Открыть подтверждение удаления (скрыто, если не передан).
 * @param options.onEdit - Обработчик иконки «Редактировать» (для деталей).
 * @param options.onSave - Обработчик сохранения формы.
 * @param options.title - Заголовок экрана по центру.
 */
export const useAdminFormHeader = ({
  editRoute,
  fallbackRoute,
  isDirty = false,
  isSubmitting = false,
  onDelete,
  onEdit,
  onSave,
  title,
}: {
  editRoute?: Href
  fallbackRoute: Href
  isDirty?: boolean
  isSubmitting?: boolean
  onDelete?: () => void
  onEdit?: () => void
  onSave?: () => void
  title: string
}) => {
  const { currentTheme } = useTheme()
  const editRouteRef = useRef(editRoute)
  const onSaveRef = useRef(onSave)
  const onEditRef = useRef(onEdit)
  const onDeleteRef = useRef(onDelete)

  useEffect(() => {
    editRouteRef.current = editRoute
    onSaveRef.current = onSave
    onEditRef.current = onEdit
    onDeleteRef.current = onDelete
  })

  const handleSave = useCallback(() => onSaveRef.current?.(), [])
  const handleDelete = useCallback(() => onDeleteRef.current?.(), [])
  const handleEdit = useCallback(() => {
    if (onEditRef.current) {
      onEditRef.current()
      return
    }
    const route = editRouteRef.current
    if (route) router.push(route)
  }, [])
  const hasSave = onSave !== undefined
  const hasDelete = onDelete !== undefined

  const renderBack = useCallback(
    (props: { tintColor?: ColorValue }) => (
      <HeaderBackButton tintColor={props.tintColor} fallbackRoute={fallbackRoute} />
    ),
    [fallbackRoute],
  )

  const renderEdit = useCallback(
    () => (
      <IconButton
        onPress={handleEdit}
        accessibilityLabel={EDIT_LABEL}
        Icon={<Ionicons size={24} name='create-outline' color={currentTheme.primary} />}
      />
    ),
    [handleEdit, currentTheme.primary],
  )

  const headerRight = useMemo(() => {
    if (!hasSave) return renderEdit

    return () => (
      <HeaderFormActions
        isDirty={isDirty}
        onSave={handleSave}
        hasDelete={hasDelete}
        onDelete={handleDelete}
        isSubmitting={isSubmitting}
      />
    )
  }, [handleDelete, handleSave, hasDelete, hasSave, isDirty, isSubmitting, renderEdit])

  return useMemo(
    () => ({ headerLeft: renderBack, headerRight, title }),
    [headerRight, renderBack, title],
  )
}
