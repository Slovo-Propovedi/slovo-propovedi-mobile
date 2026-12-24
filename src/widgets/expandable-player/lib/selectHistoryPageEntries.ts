import {
  getEntrySermon,
  type ListeningHistory,
  sortAndCapEntries,
} from 'entities/listening-history'

/**
 * Rows of the player's history page: the stored history newest first with the
 * currently playing sermon removed. The exclusion re-runs whenever the current
 * track or the history changes, so a track switch immediately drops the new
 * current sermon from the list.
 * @param entries - Stored listening history.
 * @param currentSermonId - Id of the currently playing sermon, if any.
 */
export const selectHistoryPageEntries = (
  entries: ListeningHistory,
  currentSermonId?: string,
): ListeningHistory => {
  const sorted = sortAndCapEntries(entries)

  return sorted.filter(entry => getEntrySermon(entry)?.id !== currentSermonId)
}
