import { CoverPicker } from 'widgets/admin-form-pickers'
import { type TouchedMap } from 'shared/lib/hooks/useFormTouched'
import { INPUT_LIMITS } from 'shared/lib/validation/inputLimits'
import { FormField } from 'shared/ui/form'
import { type PreacherFormValues } from '../lib/preacherFormState'

const isBlank = (value: string) => value.trim() === ''

// Поля формы проповедника: обязательное ФИО и обложка-аватарка через CoverPicker.
export const PreacherFormFields = ({
  markTouched,
  onChange,
  touched,
  values,
}: {
  markTouched: (key: 'name') => void
  onChange: <K extends keyof PreacherFormValues>(key: K, value: PreacherFormValues[K]) => void
  touched: TouchedMap<'name'>
  values: PreacherFormValues
}) => (
  <>
    <FormField
      required
      label='ФИО'
      value={values.name}
      onBlur={() => markTouched('name')}
      placeholder='Например: Иван Петров'
      maxLength={INPUT_LIMITS.preacher.name}
      onChangeText={text => onChange('name', text)}
      invalid={Boolean(touched.name) && isBlank(values.name)}
    />
    <CoverPicker
      cover={values.cover}
      value={values.artwork}
      // Неизвестный coverId существующей аватарки передаётся '' — так видна
      // кнопка «Убрать обложку»; в DTO undefined значит «не трогали».
      coverId={values.coverId === undefined ? '' : values.coverId}
      onChange={({ artwork, cover, coverId }) => {
        onChange('cover', cover)
        onChange('coverId', coverId)
        onChange('artwork', coverId === null ? '' : artwork)
      }}
    />
  </>
)
