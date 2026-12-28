import { type PreacherItem } from 'entities/preacher'
import { type APITypes } from 'shared/api'
import { type SermonFormValues } from './sermonFormInitialValues'

/**
 * Переключает выбор проповедника из каталога в форме и помечает пикер
 * тронутым: явная очистка (пустой выбор) должна уйти на сервер как `[]`.
 * @param values - Текущие значения формы.
 * @param preacher - Проповедник, которого выбирают или снимают.
 */
export const togglePreacherSelection = (
  values: SermonFormValues,
  preacher: PreacherItem,
): SermonFormValues => ({
  ...values,
  preachersTouched: true,
  selectedPreachers: values.selectedPreachers.some(selected => selected.id === preacher.id)
    ? values.selectedPreachers.filter(selected => selected.id !== preacher.id)
    : [...values.selectedPreachers, preacher],
})

// preacherIds уходит только при тронутом пикере: при нетронутом (edit с
// предзаполнением) поле опускается, чтобы не форсировать синхронизацию связей;
// явно очищенный выбор — пустой массив (сервер заменяет набор связей).
export const buildPreacherIdsField = (
  values: SermonFormValues,
): Partial<Pick<APITypes.CreateSermonDto, 'preacherIds'>> =>
  values.preachersTouched
    ? { preacherIds: values.selectedPreachers.map(preacher => preacher.id) }
    : {}
