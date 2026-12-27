import { type FullscreenTransportSlotConfig } from './FullscreenControls.types'

/**
 * Props of one Animated slot layer (shared by the persistent transport's
 * prev/next buttons and its play slot).
 * @param slot - Per-slot layer configuration.
 */
export const getFullscreenSlotLayerProps = (slot?: FullscreenTransportSlotConfig) => ({
  accessibilityElementsHidden: slot?.accessibilityElementsHidden,
  hitSlop: slot?.layerHitSlop,
  importantForAccessibility: slot?.importantForAccessibility,
  inert: slot?.inert,
  pointerEvents: slot?.pointerEvents,
})
