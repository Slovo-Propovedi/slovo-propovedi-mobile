import { useAction } from '@reatom/npm-react'
import { type Href, Stack, useRouter } from 'expo-router'
import { useState } from 'react'
import { Text, View } from 'react-native'
import { useAdminFormHeader } from 'widgets/admin-form-header'
import { type APITypes, preachersApi } from 'shared/api'
import { getErrorMessage } from 'shared/lib/error-utils'
import { useFormTouched } from 'shared/lib/hooks/useFormTouched'
import { isEmpty } from 'shared/lib/utils/isEmpty'
import { omitEqualFields } from 'shared/lib/utils/omitEqualFields'
import { showToast } from 'shared/model'
import { FormScrollView } from 'shared/ui/form'
import { useTheme } from 'shared/ui/theme'
import {
  buildCreatePreacherDto,
  buildUpdatePreacherDto,
  initialFormValues,
  type PreacherFormValues,
  preacherValidationError,
} from '../lib/preacherFormState'
import { PreacherDeleteAction } from './PreacherDeleteAction'
import { PreacherFormFields } from './PreacherFormFields'
import { styles } from './styles'

const FALLBACK_ROUTE: Href = '/admin/preachers'
const CREATE_SUCCESS_MESSAGE = 'Проповедник создан'
const UPDATE_SUCCESS_MESSAGE = 'Проповедник сохранён'
const NAME_REQUIRED_MESSAGE = 'Укажите ФИО проповедника'
const REQUIRED_FIELDS = ['name'] as const

// Форма проповедника (создание и редактирование): ФИО, обложка-аватарка. Удаление
// и «Сохранить» живут в шапке (useAdminFormHeader); диалог подтверждения — здесь.
export const PreacherForm = ({
  id = '',
  initial,
  mode,
}: {
  id?: string
  initial?: APITypes.PreacherEntity
  mode: 'create' | 'edit'
}) => {
  const router = useRouter()
  const { currentTheme } = useTheme()
  const showToastAction = useAction(showToast)
  const [initialValues] = useState<PreacherFormValues>(() => initialFormValues(initial))
  const [values, setValues] = useState<PreacherFormValues>(initialValues)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isDeleteOpen, setIsDeleteOpen] = useState(false)
  const [error, setError] = useState<null | string>(null)
  const { markAllTouched, markTouched, touched } = useFormTouched<'name'>()

  const isEdit = mode === 'edit'
  const isDirty = !isEmpty(omitEqualFields(initialValues, values))
  const name = values.name.trim()
  const updateField = <K extends keyof PreacherFormValues>(key: K, value: PreacherFormValues[K]) =>
    setValues(prev => ({ ...prev, [key]: value }))

  const rejectSubmit = (message: string) => {
    setError(message)
    showToastAction(message)
  }

  const handleSubmit = async () => {
    markAllTouched(REQUIRED_FIELDS)
    if (name.length === 0) return rejectSubmit(NAME_REQUIRED_MESSAGE)

    const validationError = preacherValidationError(values)
    if (validationError !== '') return rejectSubmit(validationError)
    if (isSubmitting) return

    setError(null)
    setIsSubmitting(true)
    const api = preachersApi.getPreachers()

    try {
      if (isEdit) {
        await api.preacherControllerUpdate(id, buildUpdatePreacherDto(values))
        showToastAction(UPDATE_SUCCESS_MESSAGE)
      } else {
        await api.preacherControllerCreate(buildCreatePreacherDto(values))
        showToastAction(CREATE_SUCCESS_MESSAGE)
      }
      router.back()
    } catch (submitError) {
      setError(getErrorMessage(submitError))
    } finally {
      setIsSubmitting(false)
    }
  }

  const headerOptions = useAdminFormHeader({
    fallbackRoute: FALLBACK_ROUTE,
    isDirty,
    isSubmitting,
    onDelete: isEdit ? () => setIsDeleteOpen(true) : undefined,
    onSave: () => void handleSubmit(),
    title: isEdit ? 'Редактировать проповедника' : 'Создать проповедника',
  })

  const submitOnEnter = () => {
    if (isDirty && !isSubmitting) void handleSubmit()
  }

  return (
    <FormScrollView onSubmit={submitOnEnter} contentContainerStyle={styles.formContent}>
      <Stack.Screen options={headerOptions} />
      {error ? (
        <View style={[styles.errorBanner, { backgroundColor: currentTheme.surface }]}>
          <Text style={[styles.errorText, { color: currentTheme.primary }]}>{error}</Text>
        </View>
      ) : null}
      <PreacherFormFields
        values={values}
        touched={touched}
        onChange={updateField}
        markTouched={markTouched}
      />
      {isEdit ? (
        <PreacherDeleteAction
          id={id}
          visible={isDeleteOpen}
          name={initial?.name ?? values.name}
          onClose={() => setIsDeleteOpen(false)}
        />
      ) : null}
    </FormScrollView>
  )
}
