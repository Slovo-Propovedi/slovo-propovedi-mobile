import { type PlaylistData } from 'entities/playlist/@x/player'
import { type AudioPlayerData } from 'entities/sermon/@x/player'
import { type LockScreenMetadata } from './PlayerService/types'
import { type PlayNewSermonDeps } from './playNewSermonTypes'

/**
 * Pushes the current track to the lock screen / media notification.
 *
 * A context-only switch keeps the same player instance, so an in-place metadata
 * update can be dropped (notably the artwork). Re-assert through the full
 * activation path so the notification/lock screen show the new art.
 * @param deps - Player side effects.
 * @param audio - Audio now playing.
 * @param playlist - Playlist that supplies the album title.
 * @param isContextOnlySwitch - Whether only the playlist context changed.
 */
export const applyLockScreenMetadata = (
  deps: Pick<PlayNewSermonDeps, 'reassertLockScreenMetadata' | 'setLockScreenMetadata'>,
  audio: AudioPlayerData,
  playlist: PlaylistData,
  isContextOnlySwitch: boolean,
) => {
  const metadata: LockScreenMetadata = {
    albumTitle: playlist.title,
    artist: audio.artist,
    artworkUrl: audio.artwork,
    title: audio.title,
  }

  if (isContextOnlySwitch) deps.reassertLockScreenMetadata(metadata)
  else deps.setLockScreenMetadata(metadata)
}
