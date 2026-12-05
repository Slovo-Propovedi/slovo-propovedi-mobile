import { type EdgeInsets } from './insetsCachePersistence'
import { useNativeFrameInsets } from './useNativeFrameInsets'
import { useNativeWindowFrame } from './useNativeWindowFrame'

/**
 * Insets of the orientation described by the latest trusted native frame, or
 * `null` where the bridge is absent (iOS/web) or that orientation was never
 * visited.
 *
 * The native `WindowInsets` event writes the frame and its orientation's cache
 * slot in one notification, so the pair is read from ONE store snapshot. A
 * wrapper that takes its padding from here flips the padding in the same commit
 * as every `useNativeWindowFrame` consumer: no frame-first, padding-second
 * re-layout on rotation.
 * @returns The frame's own orientation insets, or `null` to fall back.
 */
export const useFrameInsets = (): EdgeInsets | null => useNativeFrameInsets(useNativeWindowFrame())
