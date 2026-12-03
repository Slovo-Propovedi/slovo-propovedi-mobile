import { type APITypes, coversApi } from './generated'

// Server page size used by the catalog and the admin picker search.
const COVERS_PAGE_SIZE = 30

/**
 * One page of covers (`GET /covers`): server-side search over label/fileName
 * and server-side ordering (`sortBy`, server default `uploadedAt`).
 * @param query - Search term; blank is not sent so the server returns everything.
 * @param offset - Rows to skip from the start of the server-ordered list.
 * @param sortBy - Server sort key; omitted leaves the server default.
 */
export const fetchCoversPage = (
  query: string,
  offset: number,
  sortBy?: APITypes.CoversControllerFindAllSortBy,
): Promise<APITypes.CoversListDto> =>
  coversApi.getCovers().coversControllerFindAll({
    limit: COVERS_PAGE_SIZE,
    offset,
    query: query.trim() || undefined,
    sortBy,
  })
