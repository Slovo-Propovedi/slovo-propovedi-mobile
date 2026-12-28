import {
  mapCoverToCoverData,
  mapPlaylistSermonToSermonShape,
  type PlaylistData,
} from 'entities/playlist/@x/section'
import { type APITypes } from 'shared/api'
import { nullIfEmpty } from 'shared/lib/utils/nullIfEmpty'
import { type PreacherShape, type SermonShape } from 'shared/model'
import { mapSectionRefToSectionData } from './mapSectionRefToSectionData'

// SectionPlaylist не несёт серверных агрегатов: выводим их из проповедей
// по тем же правилам (сумма всех длительностей или null; уникальные проповедники).
const sumDurationSeconds = (sermons: SermonShape[]): null | number => {
  if (sermons.length === 0) return null
  let total = 0
  for (const sermon of sermons) {
    if (typeof sermon.durationSeconds !== 'number') return null
    total += sermon.durationSeconds
  }
  return total
}

const collectPreachers = (sermons: SermonShape[]): PreacherShape[] => {
  const seen = new Set<string>()
  const preachers: PreacherShape[] = []
  for (const preacher of sermons.flatMap(sermon => sermon.preachers ?? [])) {
    if (seen.has(preacher.id)) continue
    seen.add(preacher.id)
    preachers.push(preacher)
  }
  return preachers
}

/**
 * Маппер: SectionPlaylist (API) -> PlaylistData (App).
 *
 * Живёт в `entities/section`, т.к. Его единственный потребитель —
 * `mapSectionEntityToSectionData` (секция резолвит свои плейлисты). Раньше
 * лежал в `entities/playlist` и импортировался обратно через
 * `playlist/@x/section`, что после выноса `mapSectionEntityToSectionData`
 * в `section/@x/playlist` замкнуло require-цикл section ↔ playlist.
 * @param apiPlaylist - Плейлист внутри секции из API.
 */
export const mapSectionPlaylistToPlaylistData = (
  apiPlaylist: APITypes.SectionPlaylist,
): PlaylistData => {
  const sermons = apiPlaylist.sermons.map(mapPlaylistSermonToSermonShape)

  return {
    artwork: nullIfEmpty(apiPlaylist.artwork),
    artworkBlurhash: nullIfEmpty(apiPlaylist.artworkBlurhash),
    cover: mapCoverToCoverData(apiPlaylist.cover),
    description: apiPlaylist.description ?? undefined,
    durationSeconds: sumDurationSeconds(sermons),
    id: apiPlaylist.id,
    preachers: collectPreachers(sermons),
    sections: apiPlaylist.sections.map(mapSectionRefToSectionData),
    sermons,
    title: apiPlaylist.title,
  }
}
