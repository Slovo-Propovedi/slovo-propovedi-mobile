import { type APITypes } from 'shared/api'
import { maxLengthError } from 'shared/lib/validation/formValidation'
import { INPUT_LIMITS } from 'shared/lib/validation/inputLimits'

export interface PreacherFormValues {
  /** Preview URL only: derived from the entity avatar or the picked cover. */
  artwork: string
  cover: APITypes.CoverDto | null
  /** `undefined` means untouched: an update keeps the server cover. */
  coverId?: null | string
  name: string
}

export const initialFormValues = (
  initial?: APITypes.PreacherEntity | null,
): PreacherFormValues => ({
  artwork: initial?.avatar ?? '',
  cover: null,
  name: initial?.name ?? '',
})

const trimmedName = (values: PreacherFormValues) => values.name.trim()

/**
 * Create body: the trimmed name and the cover id (null when no cover is picked).
 * @param values - Current form values.
 */
export const buildCreatePreacherDto = (values: PreacherFormValues): APITypes.CreatePreacherDto => ({
  coverId: values.coverId ?? null,
  name: trimmedName(values),
})

/**
 * Update body: the trimmed name and `coverId` only when the cover was touched
 * (the entity exposes the avatar URL but not the cover id, so an untouched
 * cover must be omitted instead of clearing it).
 * @param values - Current form values.
 */
export const buildUpdatePreacherDto = (values: PreacherFormValues): APITypes.UpdatePreacherDto => {
  const dto: APITypes.UpdatePreacherDto = { name: trimmedName(values) }
  if (values.coverId !== undefined) dto.coverId = values.coverId

  return dto
}

/**
 * Validation error for the preacher form; '' means within the limits.
 * @param values - Current form values.
 */
export const preacherValidationError = (values: PreacherFormValues): string =>
  maxLengthError(values.name, INPUT_LIMITS.preacher.name, 'ФИО')
