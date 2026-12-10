import {
  buildManualPlaylist,
  getResumePosition,
  historyAtom,
  sermonProgressAtom,
} from 'entities/listening-history/@x/player'
import { type AudioPlayerData } from 'entities/sermon/@x/player'
import { ctx } from 'shared/lib/reatom-ctx'
import {
  currentAudioAtom,
  currentPlaylistAtom,
  durationAtom,
  isPlayingAtom,
  positionAtom,
} from '../model'
import { applyLockScreenMetadata } from './applyLockScreenMetadata'
import { buildPlaybackAudios } from './buildPlaybackAudios'
import { type PlayNewSermonDeps, type PlayNewSermonProps } from './playNewSermonTypes'
import { guardOfflinePlayback } from './playOfflineGuard'
import { startSermonPlayback } from './startSermonPlayback'
import { resetStartupAttempts } from './startupGuard'

export const playNewSermonAsync = async (
  { playlist, sermon }: PlayNewSermonProps,
  deps: PlayNewSermonDeps,
) => {
  if (!sermon.audioUrl) return

  const sermonId = sermon.id

  // A sermon can be played without a playlist context: fall back to the
  // synthetic single-sermon playlist derived from the sermon itself.
  const playableSermon: AudioPlayerData = { ...sermon, audioUrl: sermon.audioUrl }
  const effectivePlaylist = playlist ?? buildManualPlaylist(playableSermon)

  const currentAudio = ctx.get(currentAudioAtom)
  const currentPlaylist = ctx.get(currentPlaylistAtom)
  const isSameSermon = currentAudio?.id === sermonId
  // A known, different playlist context is a real switch request; an unknown
  // current playlist keeps the Issue #99 no-op.
  const playlistChanged = currentPlaylist !== null && currentPlaylist.id !== effectivePlaylist.id
  const isSameSermonPlaying = isSameSermon && ctx.get(isPlayingAtom)
  const isContextOnlySwitch = isSameSermonPlaying && playlistChanged

  // Issue #99: tapping the sermon that is already playing in the same playlist is a no-op.
  if (isSameSermonPlaying && !playlistChanged) return

  if (deps.isRepeatTapSuppressed(sermonId)) return

  deps.markPlayStarted(sermonId)

  try {
    if (await guardOfflinePlayback(sermon.audioUrl, deps.isOnline)) return
    const currentPosition = ctx.get(positionAtom)
    const currentDuration = ctx.get(durationAtom)
    const history = ctx.get(historyAtom)
    const progressRecords = ctx.get(sermonProgressAtom)
    const { historyAudio, newAudio } = buildPlaybackAudios(playableSermon, effectivePlaylist)

    const oldAudio = currentAudio

    await deps.setCurrentAudio(newAudio)
    await deps.setCurrentPlaylist(effectivePlaylist)

    if (oldAudio?.id && oldAudio.id !== sermonId)
      await deps.recordSermonSwitch({
        markOldCompleted: false,
        newAudio: historyAudio,
        newPlaylist: effectivePlaylist,
        oldDurationMs: currentDuration,
        oldPositionMs: Math.max(0, currentPosition),
        oldSermonId: oldAudio.id,
      })

    // Same sermon already playing + different playlist: the context (artwork,
    // playlist/queue, lock screen) is swapped above and playback keeps running
    // from the current position — no restart, no re-play.
    await startSermonPlayback({
      currentPosition,
      history,
      isSameSermon,
      isSameSermonPlaying,
      newAudio,
      play: deps.play,
      replaceAudio: deps.replaceAudio,
      resumeAfterPause: deps.resumeAfterPause,
      resumeMs: getResumePosition(history, sermonId, progressRecords),
      seekTo: deps.seekTo,
      sermonId,
    })

    // A context-only switch keeps playback running, so it must not re-record a
    // playback start (which can rebuild the entry at position 0). Playback did
    // not restart, so the history entry is left as is.
    if ((!oldAudio?.id || oldAudio.id === sermonId) && !isContextOnlySwitch)
      void deps.recordPlaybackStart(historyAudio, effectivePlaylist)

    // A manual playback start proves the player works: clear a stuck startup
    // guard so the next cold start restores state again.
    void resetStartupAttempts().catch(error => {
      console.warn('[playNewSermon] failed to reset startup guard:', error)
    })

    applyLockScreenMetadata(deps, newAudio, effectivePlaylist, isContextOnlySwitch)
  } catch (error) {
    deps.clearSuppressionOnError(sermonId)
    throw error
  } finally {
    deps.markPlayFinished(sermonId)
  }
}
