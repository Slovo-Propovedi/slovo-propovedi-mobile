import { useNativeFrameInsets, useNativeWindowFrame, useOrientationInsets } from 'shared/ui/layout'
import { usePlayerWindowSize } from './usePlayerWindowSize'

/**
 * Rotation-fresh window viewport for the player geometry: the earliest truthful
 * frame (Android inset-sync bridge, ~10 ms after rotation) wins over the lagging
 * RN `useWindowDimensions` during the rotation window, paired with the insets of
 * THAT orientation from the same store snapshot. Every rotation-dependent piece
 * of the fullscreen arrangement derives from this single hook, so the box, fit,
 * frames and poses re-layout in one commit with no stale portrait frame.
 */
export const usePlayerViewport = () => {
  const { fontScale, height, width } = usePlayerWindowSize()
  const windowInsets = useOrientationInsets()
  const nativeFrame = useNativeWindowFrame()
  const frameInsets = useNativeFrameInsets(nativeFrame)

  return { fontScale, height, insets: frameInsets ?? windowInsets, width }
}
