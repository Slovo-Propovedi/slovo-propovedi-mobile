// Mirrors the server's `artist` / `search` maxLength: a longer param cannot
// name a real preacher and must not reach `GET /sermons`.
const MAX_ARTIST_LENGTH = 200

/**
 * Parses the route's `artist` param: trims it and rejects blank or oversized
 * values that cannot name a real preacher.
 * @param param - Raw route param, possibly absent or repeated.
 * @returns The trimmed artist name, or `null` when the param is invalid.
 */
export const parseArtist = (param: string | string[] | undefined): null | string => {
  if (typeof param !== 'string') return null

  const artist = param.trim()
  if (!artist || artist.length > MAX_ARTIST_LENGTH) return null

  return artist
}
