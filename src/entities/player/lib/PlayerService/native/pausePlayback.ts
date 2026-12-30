import { ctx } from 'shared/lib/reatom-ctx'
import { setPauseTypeAction } from '../../../pauseType'
import { disarmResumeIntent } from './disarmResumeIntent'
import { playbackController } from './PlaybackController'
import { playlistEngine } from './PlaylistEngine'

/**
 * Pauses via the controller, recording the pause type first. A manual pause
 * disarms the native focus-resume intent; an auto pause keeps it armed so the
 * system interruption can still resume playback.
 * @param pauseType - `'auto'` for a system interruption, otherwise manual.
 */
export const pausePlayback = async (pauseType?: 'auto' | 'manual'): Promise<void> => {
  void setPauseTypeAction(ctx, pauseType === 'auto' ? 'auto' : 'manual')
  await playbackController.pause(playlistEngine.getPlaylist())
  if (pauseType !== 'auto') disarmResumeIntent()
}
