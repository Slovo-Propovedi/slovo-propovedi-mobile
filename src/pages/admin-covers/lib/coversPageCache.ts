import { type APITypes } from 'shared/api'
import { coversSchemas } from 'shared/api/generated'
import { createSessionCache } from 'shared/lib/session-cache'

// Recent query/sort combinations kept warm in the session cache (one first page
// each), mirroring the per-playlist snapshot bound.
const MAX_CACHED_COVER_PAGES = 50

/** First page of the covers catalog per query/sort combination. */
export const coversPageCache = createSessionCache<APITypes.CoversListDto>({
  maxEntries: MAX_CACHED_COVER_PAGES,
  name: 'adminCoversPage',
  schema: coversSchemas.CoversControllerFindAll200Response,
})

/**
 * Cache key of one query/sort/direction combination; the query is trimmed so
 * padding does not split the same search into two entries.
 * @param query - Search term of the page.
 * @param sortBy - Server sort key of the page.
 * @param order - Effective sort direction of the page.
 */
export const coversPageCacheKey = (
  query: string,
  sortBy: APITypes.CoversControllerFindAllSortBy,
  order: APITypes.CoversControllerFindAllOrder,
) => `${query.trim()}|${sortBy}|${order}`
