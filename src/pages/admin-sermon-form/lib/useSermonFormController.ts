import { useAction } from '@reatom/npm-react'
import { useRouter } from 'expo-router'
import { useCallback, useState } from 'react'
import { type PreacherItem } from 'entities/preacher'
import { type APITypes, sermonsApi } from 'shared/api'
import { getErrorMessage } from 'shared/lib/error-utils'
import { type TouchedMap, useFormTouched } from 'shared/lib/hooks/useFormTouched'
import { isEmpty } from 'shared/lib/utils/isEmpty'
import { omitEqualFields } from 'shared/lib/utils/omitEqualFields'
import { showToast } from 'shared/model'
import { initialFormValues, type SermonFormValues } from './sermonFormInitialValues'
import { buildCreateSermonDto, buildUpdateSermonDto } from './sermonFormPayload'
import { applyChapterEndChange, resolveVerse, verseError } from './sermonFormState'
import { sermonRequiredError, sermonValidationError } from './sermonFormValidation'
import { togglePreacherSelection } from './sermonPreacherBinding'

export interface SermonFormController {
  error: null | string
  isDirty: boolean
  isSubmitting: boolean
  markTouched: (key: 'artist' | 'title') => void
  onChange: <K extends keyof SermonFormValues>(key: K, value: SermonFormValues[K]) => void
  onChapterEndChange: (value: string) => void
  onTogglePreacher: (preacher: PreacherItem) => void
  save: () => Promise<void>
  touched: TouchedMap<'artist' | 'title'>
  values: SermonFormValues
}

const CREATE_SUCCESS_MESSAGE = 'Проповедь создана'
const UPDATE_SUCCESS_MESSAGE = 'Проповедь сохранена'
const REQUIRED_FIELDS = ['title', 'artist'] as const

/**
 * Состояние формы проповеди и отправка create/update. Название и проповедник
 * обязательны; невалидный ввод стихов блокирует отправку (inline-ошибка уже
 * видна). Смена конца главы переключает режим стихов.
 * @param mode - Параметры режима формы.
 * @param mode.id - Идентификатор проповеди (только для edit).
 * @param mode.initial - Исходная сущность для edit (стабильные пропсы).
 * @param mode.mode - Создание или редактирование.
 */
export const useSermonFormController = ({
  id = '',
  initial,
  mode,
}: {
  id?: string
  initial?: APITypes.SermonEntity
  mode: 'create' | 'edit'
}): SermonFormController => {
  const router = useRouter()
  const showToastAction = useAction(showToast)
  const [initialValues] = useState<SermonFormValues>(() => initialFormValues(initial))
  const [values, setValues] = useState<SermonFormValues>(initialValues)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<null | string>(null)
  const { markAllTouched, markTouched, touched } = useFormTouched<'artist' | 'title'>()

  const isDirty = !isEmpty(omitEqualFields(initialValues, values))

  const onChange = useCallback(
    <K extends keyof SermonFormValues>(key: K, value: SermonFormValues[K]) =>
      setValues(prev => ({ ...prev, [key]: value })),
    [],
  )

  const onChapterEndChange = useCallback(
    (value: string) => setValues(prev => applyChapterEndChange(prev, value)),
    [],
  )

  const onTogglePreacher = useCallback(
    (preacher: PreacherItem) => setValues(prev => togglePreacherSelection(prev, preacher)),
    [],
  )

  const save = useCallback(async () => {
    markAllTouched(REQUIRED_FIELDS)
    const requiredError = sermonRequiredError(values)
    if (requiredError !== '') {
      setError(requiredError)
      showToastAction(requiredError)
      return
    }
    if (verseError(values) !== '' || resolveVerse(values) === undefined) return

    const validationError = sermonValidationError(values)
    if (validationError !== '') {
      setError(validationError)
      showToastAction(validationError)
      return
    }

    setError(null)
    setIsSubmitting(true)
    const api = sermonsApi.getSermons()

    try {
      if (mode === 'edit') {
        await api.sermonControllerUpdate(id, buildUpdateSermonDto(values))
        showToastAction(UPDATE_SUCCESS_MESSAGE)
      } else {
        await api.sermonControllerCreate(buildCreateSermonDto(values))
        showToastAction(CREATE_SUCCESS_MESSAGE)
      }
      router.back()
    } catch (submitError) {
      setError(getErrorMessage(submitError))
    } finally {
      setIsSubmitting(false)
    }
  }, [id, markAllTouched, mode, router, showToastAction, values])

  return {
    error,
    isDirty,
    isSubmitting,
    markTouched,
    onChange,
    onChapterEndChange,
    onTogglePreacher,
    save,
    touched,
    values,
  }
}
