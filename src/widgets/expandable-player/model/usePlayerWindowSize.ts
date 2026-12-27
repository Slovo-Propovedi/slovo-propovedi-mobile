import { useWindowDimensions } from 'react-native'
import { resolveViewportSize, useNativeWindowFrame } from 'shared/ui/layout'

/**
 * Rotation-fresh window size for the player geometry: the earliest truthful
 * frame (Android inset-sync bridge, ~10 ms after rotation) wins over the
 * lagging RN `useWindowDimensions` during the rotation window, so the box and
 * every consumer derived from it re-layout in one commit. Use
 * `usePlayerViewport` when the orientation's insets are needed too.
 */
export const usePlayerWindowSize = () => {
  const { fontScale, height: windowHeight, width: windowWidth } = useWindowDimensions()
  const nativeFrame = useNativeWindowFrame()
  const { height, width } = resolveViewportSize(nativeFrame, windowWidth, windowHeight)

  return { fontScale, height, width }
}
