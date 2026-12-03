import { type APITypes } from 'shared/api'
import { type PlaylistData } from '../playlistDataSchema'

type CoverData = NonNullable<PlaylistData['cover']>

/**
 * Маппер: CoverDto (API) -> цвета обложки PlaylistData.
 *
 * Клиент потребляет только два серверных цвета; остальные поля обложки
 * (blurhash, URL, id) в доменную модель плейлиста не попадают.
 * @param cover - Вложенная обложка из API, либо null.
 */
export const mapCoverToCoverData = (cover: APITypes.CoverDto | null): CoverData | null =>
  cover
    ? {
        bottomColor: cover.bottomColor,
        primaryColor: cover.primaryColor,
      }
    : null
