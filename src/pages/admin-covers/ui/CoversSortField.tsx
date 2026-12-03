import { type APITypes } from 'shared/api'
import { AdminSelect, type AdminSelectOption } from 'shared/ui'

const SORT_OPTIONS: AdminSelectOption<APITypes.CoversControllerFindAllSortBy>[] = [
  { label: 'По дате загрузки', value: 'uploadedAt' },
  { label: 'По имени', value: 'name' },
  { label: 'По идентификатору', value: 'id' },
]

/**
 * Server-side sort selector for the covers catalog: the control only reports
 * the chosen key, ordering happens on the server.
 * @param props - Current sort key and change handler.
 * @param props.onChange - Receives the chosen sort key.
 * @param props.value - Current sort key.
 */
export const CoversSortField = ({
  onChange,
  value,
}: {
  onChange: (sortBy: APITypes.CoversControllerFindAllSortBy) => void
  value: APITypes.CoversControllerFindAllSortBy
}) => (
  <AdminSelect
    value={value}
    onChange={onChange}
    options={SORT_OPTIONS}
    accessibilityLabel='Сортировка обложек'
  />
)
