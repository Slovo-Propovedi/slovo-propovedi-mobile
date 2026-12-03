import { type APITypes, coversApi } from './generated'

// Server page size used by the catalog and the admin picker search.
const COVERS_PAGE_SIZE = 30

/**
 * One page of covers (`GET /covers`): server-side search over label/fileName,
 * ordered by the server (created_at DESC, id DESC).
 * @param query - Search term; blank is not sent so the server returns everything.
 * @param offset - Rows to skip from the start of the server-ordered list.
 */
export const fetchCoversPage = (query: string, offset: number): Promise<APITypes.CoversListDto> =>
  coversApi.getCovers().coversControllerFindAll({
    limit: COVERS_PAGE_SIZE,
    offset,
    query: query.trim() || undefined,
  })
