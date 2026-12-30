import { audioCacheService, PART_SUFFIX } from 'entities/offline-cache/@x/player'
import { ctx } from 'shared/lib/reatom-ctx'
import { positionAtom } from '../../../model'
import { setPauseTypeAction } from '../../../pauseType'
import { playlistEngine } from './PlaylistEngine'
import { markSourceSwapInFlight } from './playlistStatusHandler'
import { resolveEngineAudioUrl } from './resolveEngineAudioUrl'

interface SourceSwapPlayer {
  getCurrentSourceUri: () => null | string
  play: () => Promise<void>
  swapSource: (resolvedUrl: string, positionMs: number) => Promise<unknown>
}

const CACHE_URI_PREFIX = 'file://'

const isLocalFileUri = (sourceUrl: string): boolean => sourceUrl.startsWith(CACHE_URI_PREFIX)

const sourceAlreadyServesCache = (sourceUrl: null | string): boolean =>
  sourceUrl !== null && isLocalFileUri(sourceUrl) && !sourceUrl.endsWith(PART_SUFFIX)

const runResumeWithSourceSwap = async (
  player: SourceSwapPlayer,
  requestedAudioUrl: string,
): Promise<void> => {
  // Live engine truth beats atoms and queued status events: if native playback
  // is already running (e.g. headset AUDIOFOCUS_GAIN resumed the queue), any
  // swap/play would restart or interrupt it and feed the oscillation (#80).
  if (playlistEngine.getStatus().isPlaying) return

  const audioUrl = resolveEngineAudioUrl(requestedAudioUrl)
  let cachedUri: null | string = null
  try {
    cachedUri = await audioCacheService.getCachedUri(audioUrl)
  } catch (error) {
    console.error('[resumeWithSourceSwap] cache check failed:', error)
  }

  // Re-check after the async cache lookup: playback may have started meanwhile.
  if (playlistEngine.getStatus().isPlaying) return

  const isTrackCached = cachedUri !== null
  const isPlayerBoundToCache = sourceAlreadyServesCache(player.getCurrentSourceUri())

  // Agreement means the bound source still exists — the file is there, or no
  // cache is involved at all. Anything else needs a re-resolve.
  if (isTrackCached === isPlayerBoundToCache) return player.play()

  markSourceSwapInFlight()
  await player.swapSource(cachedUri ?? audioUrl, ctx.get(positionAtom))
  await player.play()
  // The settled playing:true edge closes the swap window but is suppressed in
  // playlistStatusHandler, so the interruption handler never clears pauseType.
  void setPauseTypeAction(ctx, null)
}

let inFlightResume: null | Promise<void> = null

/**
 * Resumes playback after pause, swapping the queue's current source to the
 * cached file when the background download finished after the track had
 * started streaming from the server (issue #107). No-ops when the live engine
 * is already playing; concurrent calls share a single in-flight promise.
 * @param player - Queue control actions used to swap the source and resume.
 * @param requestedAudioUrl - Network URL of the track being resumed.
 */
export const resumeWithSourceSwap = (
  player: SourceSwapPlayer,
  requestedAudioUrl: string,
): Promise<void> => {
  if (inFlightResume) return inFlightResume
  inFlightResume = runResumeWithSourceSwap(player, requestedAudioUrl).finally(() => {
    inFlightResume = null
  })
  return inFlightResume
}
