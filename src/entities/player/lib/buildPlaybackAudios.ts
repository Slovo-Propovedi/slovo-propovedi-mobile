import { type PlaylistData } from 'entities/playlist/@x/player'
import { type AudioPlayerData } from 'entities/sermon/@x/player'
import { nullIfEmpty } from 'shared/lib/utils/nullIfEmpty'

/**
 * Builds the two audio snapshots of a play request. The player snapshot
 * resolves missing artwork from the context playlist; the history snapshot
 * keeps the sermon's OWN artwork, never the resolved playlist fallback — a
 * later playlist-context play must re-resolve the cover instead of inheriting
 * this playlist's artwork as the sermon's own. The blurhash follows the same
 * rule for the same reason.
 * @param sermon - Sermon being played (with a guaranteed audio url).
 * @param playlist - Playlist context supplying the artwork fallback.
 * @returns Player audio and history audio snapshots.
 */
export const buildPlaybackAudios = (
  sermon: AudioPlayerData,
  playlist: PlaylistData,
): { historyAudio: AudioPlayerData; newAudio: AudioPlayerData } => {
  const { artist, artwork, audioUrl, id, title, ...other } = sermon

  const newAudio: AudioPlayerData = {
    ...other,
    artist,
    artwork: artwork ?? playlist.artwork,
    artworkBlurhash: other.artworkBlurhash ?? playlist.artworkBlurhash,
    audioUrl,
    id,
    title,
  }

  return {
    historyAudio: {
      ...newAudio,
      artwork: nullIfEmpty(artwork),
      artworkBlurhash: nullIfEmpty(other.artworkBlurhash),
    },
    newAudio,
  }
}
