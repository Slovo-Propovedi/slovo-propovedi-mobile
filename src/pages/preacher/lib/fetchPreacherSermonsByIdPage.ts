import { mapAllSermonsResponse, type SermonData } from 'entities/sermon'
import { type APITypes, preachersApi } from 'shared/api'

const PREACHER_PAGE_SIZE = 20

interface PreacherSermonsPage {
  nextCursor: null | string
  sermons: SermonData[]
}

/**
 * Fetches one cursor page of a preacher's sermons through
 * `GET /preachers/{id}/sermons`; the server already filters by the preacher.
 * @param preacherId - Preacher uuid.
 * @param cursor - Keyset cursor of the previous page; omitted for the first page.
 */
export const fetchPreacherSermonsByIdPage = async (
  preacherId: string,
  cursor?: string,
): Promise<PreacherSermonsPage> => {
  const params: APITypes.PreacherControllerFindSermonsParams = { take: PREACHER_PAGE_SIZE }
  if (cursor !== undefined) params.cursor = cursor

  const response = await preachersApi
    .getPreachers()
    .preacherControllerFindSermons(preacherId, params)

  return { nextCursor: response.nextCursor ?? null, sermons: mapAllSermonsResponse(response) }
}
