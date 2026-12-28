import {
  mapCoverToCoverData,
  mapPlaylistSermonToSermonShape,
  type PlaylistData,
} from 'entities/playlist/@x/section'
import { type APITypes } from 'shared/api'
import { nullIfEmpty } from 'shared/lib/utils/nullIfEmpty'
import { mapSectionRefToSectionData } from './mapSectionRefToSectionData'

/**
 * Маппер: SectionPlaylist (API) -> PlaylistData (App).
 *
 * Живёт в `entities/section`, т.к. Его единственный потребитель —
 * `mapSectionEntityToSectionData` (секция резолвит свои плейлисты). Раньше
 * лежал в `entities/playlist` и импортировался обратно через
 * `playlist/@x/section`, что после выноса `mapSectionEntityToSectionData`
 * в `section/@x/playlist` замкнуло require-цикл section ↔ playlist.
 *
 * Серверные агрегаты (`durationSeconds`, `preachers`) переносятся напрямую из
 * `SectionPlaylist`; `??` держит легаси-форму без них (null / пустой список).
 * @param apiPlaylist - Плейлист внутри секции из API.
 */
export const mapSectionPlaylistToPlaylistData = (
  apiPlaylist: APITypes.SectionPlaylist,
): PlaylistData => ({
  artwork: nullIfEmpty(apiPlaylist.artwork),
  artworkBlurhash: nullIfEmpty(apiPlaylist.artworkBlurhash),
  cover: mapCoverToCoverData(apiPlaylist.cover),
  description: apiPlaylist.description ?? undefined,
  durationSeconds: apiPlaylist.durationSeconds ?? null,
  id: apiPlaylist.id,
  preachers: apiPlaylist.preachers?.map(({ avatar, id, name }) => ({ avatar, id, name })) ?? [],
  sections: apiPlaylist.sections.map(mapSectionRefToSectionData),
  sermons: apiPlaylist.sermons.map(mapPlaylistSermonToSermonShape),
  title: apiPlaylist.title,
})
