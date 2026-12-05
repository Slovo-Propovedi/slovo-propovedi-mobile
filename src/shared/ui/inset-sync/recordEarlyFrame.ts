import { PixelRatio } from 'react-native'
import { recordFrameOnly } from '../layout/lib/insetsCacheFrame'
import { getOrientation } from '../layout/lib/insetsCacheSeed'
import { type NativeFramePayload } from './types'

/**
 * Applies the early frame-only rotation event at the boundary: px → dp, an
 * orientation cross-check, then a frame record with NO insets (the payload
 * carries none). The frame flips the store to the target orientation, so
 * `useFrameInsets` reads that orientation's already-cached slot and the
 * wrapper's padding commits before the first drawn frame. A frame whose
 * dimensions contradict its stated orientation would read the wrong slot, so
 * it is dropped — the authoritative insets dispatch reconciles the pair a few
 * ms later either way.
 * @param payload - Frame-only payload of `onFrameChanged`.
 */
export const recordEarlyFrame = (payload: NativeFramePayload): void => {
  const scale = PixelRatio.get()
  const width = payload.frameWidth / scale
  const height = payload.frameHeight / scale

  if (width <= 0 || height <= 0) return
  if (getOrientation(width, height) !== payload.orientation) return

  recordFrameOnly(width, height)
}
