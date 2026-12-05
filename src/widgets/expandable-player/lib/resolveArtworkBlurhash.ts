import { type PlaylistData } from 'entities/playlist'
import { type AudioPlayerData } from 'entities/sermon'

/**
 * BlurHash shown for the player artwork: the sermon's own server hash, or the
 * playlist cover hash as a fallback. The fallback is the same one playback uses
 * when it seeds the audio data, so the background and the square cover paint
 * the same artwork from the first frame instead of a grey skeleton.
 * @param audio - The current sermon audio.
 * @param playlist - The playlist holding the audio, when known.
 */
export const resolveArtworkBlurhash = (
  audio: Pick<AudioPlayerData, 'artworkBlurhash'>,
  playlist: null | Pick<PlaylistData, 'artworkBlurhash'>,
): null | string | undefined => audio.artworkBlurhash ?? playlist?.artworkBlurhash
