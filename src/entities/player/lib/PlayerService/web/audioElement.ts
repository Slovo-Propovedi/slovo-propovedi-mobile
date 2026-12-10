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
  // Create the element without a source first: once src is set the browser
  // starts its resource-selection algorithm with the default `preload='auto'`,
  // and the cold-start restore element would download the whole previous file
  // before anything is played. `metadata` loads only duration/seek ranges until
  // an explicit play() asks for the body.
  const audio = new Audio()
  audio.preload = 'metadata'
  audio.src = audioUrl
  if (playbackRate !== 1) audio.playbackRate = playbackRate
  cacheOnFirstPlayback(audio, audioUrl)
  return audio
}
