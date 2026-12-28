import { type APITypes } from 'shared/api'
import { type PreacherItem } from '../model'

/**
 * Маппер: PreacherEntity (API) -> PreacherItem (App). `avatar: null` остаётся
 * null — заглушку выбирает UI.
 * @param apiPreacher - Проповедник из API.
 */
export const mapPreacherEntityToPreacherItem = (
  apiPreacher: APITypes.PreacherEntity,
): PreacherItem => ({
  avatar: apiPreacher.avatar,
  id: apiPreacher.id,
  name: apiPreacher.name,
})
