import { type PlaybackRate } from '../../../playback-rate'
import { autoCacheOnPlay } from './autoCache'

/**
 * Starts background caching on the element's first real playback. Creating the
 * element alone (e.g. The cold-start restore of the last sermon) must not
 * download the whole file: that download competes for bandwidth with the track
 * the listener actually opened, which can stall its metadata load on web.
 * @param audio - Freshly created element for the track.
 * @param audioUrl - Network URL of the track to (optionally) cache.
 */
const cacheOnFirstPlayback = (audio: HTMLAudioElement, audioUrl: string): void => {
  const onPlaying = () => {
    audio.removeEventListener('playing', onPlaying)
    autoCacheOnPlay(audioUrl)
  }

  audio.addEventListener('playing', onPlaying)
}

export const createWebAudioElement = (
  audioUrl: string,
  playbackRate: PlaybackRate,
): HTMLAudioElement => {
  const audio = new Audio(audioUrl)
  if (playbackRate !== 1) audio.playbackRate = playbackRate
  cacheOnFirstPlayback(audio, audioUrl)
  return audio
}
