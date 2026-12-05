import { type SermonData } from 'entities/sermon'

const normalize = (value: string) => value.trim().toLowerCase()

/**
 * Case-insensitive playlist filter over the sermon's title and artist.
 * @param sermons - Sermons shown by the playlist, in playlist order.
 * @param query - Raw query from the pill; surrounding spaces are ignored.
 * @returns The same array for an empty query, or only matching sermons.
 */
export const filterSermonsByQuery = (sermons: SermonData[], query: string): SermonData[] => {
  const needle = normalize(query)
  if (needle.length === 0) return sermons

  return sermons.filter(
    sermon => normalize(sermon.title).includes(needle) || normalize(sermon.artist).includes(needle),
  )
}
