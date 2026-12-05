import { type PlaylistData } from 'entities/playlist'
import { type AudioPlayerData } from 'entities/sermon'

/**
 * BlurHash shown for the player artwork. The nested cover hash comes first: it
 * is the app-wide placeholder source and is populated for every record, while
 * the flat `artworkBlurhash` is backfilled server-side and still null for old
 * records. The flat fields stay as a legacy fallback for persisted player state
 * (an AsyncStorage round-trip of old AudioPlayerData may lack `cover`).
 * The playlist cover backs sermons without their own artwork, so the background
 * and the square cover paint the same artwork from the first frame instead of a
 * grey skeleton.
 * @param audio - The current sermon audio.
 * @param playlist - The playlist holding the audio, when known.
 */
export const resolveArtworkBlurhash = (
  audio: Pick<AudioPlayerData, 'artworkBlurhash' | 'cover'>,
  playlist: null | Pick<PlaylistData, 'artworkBlurhash' | 'cover'>,
): null | string | undefined =>
  audio.cover?.blurhash ??
  audio.artworkBlurhash ??
  playlist?.cover?.blurhash ??
  playlist?.artworkBlurhash
