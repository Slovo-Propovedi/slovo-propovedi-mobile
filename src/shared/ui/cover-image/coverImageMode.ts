import { type ImageTransition } from 'expo-image'
import { Platform } from 'react-native'

// On web the startup splash hides #root while cached sections mount, so a lazy <img>
// defers indefinitely until an unrelated re-render. Viewport gating is done by
// `useNearViewport` instead, and the <img> itself always loads eagerly there.
// `loading='lazy'` is therefore only ever passed on native.
export const getLoadingMode = (eager: boolean): 'eager' | 'lazy' =>
  Platform.OS === 'web' || eager ? 'eager' : 'lazy'

// A cover view is resized (and its drawable re-requested) whenever the slider
// relayouts it, e.g. on a rotation. expo-image treats that re-request as a new
// source and replays the crossfade; when the drawable came from the cache the
// image is already there, so the replay only reads as a flash. Skip the
// transition for cache hits and keep it for genuinely fresh (network) images.
export const getTransition = (duration: number): ImageTransition | number =>
  duration === 0 ? 0 : { duration, skipOnCacheHit: 'all' }
