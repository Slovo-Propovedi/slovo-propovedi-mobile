import { type APITypes } from 'shared/api'
import { type PlaylistData } from '../playlistDataSchema'

type CoverData = NonNullable<PlaylistData['cover']>

/**
 * Маппер: CoverDto (API) -> данные обложки доменной модели.
 *
 * Клиент потребляет серверные цвета, BlurHash (заглушка на время загрузки
 * картинки) и размеры оригинала (аспект декодирования заглушки); остальные поля
 * обложки (URL, id) в доменную модель не попадают.
 * @param cover - Вложенная обложка из API, либо null.
 */
export const mapCoverToCoverData = (cover: APITypes.CoverDto | null): CoverData | null =>
  cover
    ? {
        blurhash: cover.blurhash ?? null,
        bottomColor: cover.bottomColor,
        imageHeight: cover.imageHeight,
        imageWidth: cover.imageWidth,
        primaryColor: cover.primaryColor,
      }
    : null
