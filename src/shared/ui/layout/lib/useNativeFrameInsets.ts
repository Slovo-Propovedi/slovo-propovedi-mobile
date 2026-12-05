import { useSyncExternalStore } from 'react'
import { getInsetsForOrientation } from './insetsCache'
import { type WindowFrame } from './insetsCacheFrame'
import { subscribeToInsetsCache } from './insetsCacheListeners'
import { type EdgeInsets } from './insetsCachePersistence'

/**
 * Cached insets of the orientation the trusted native frame describes, or
 * `null` when the frame is absent (iOS/web, before the first delivery) or that
 * orientation was never visited.
 *
 * The native event writes the frame and its orientation's slot in one
 * notification, so this accessor pairs a viewport with the bars of the SAME
 * orientation. Consumers deriving geometry from `useNativeWindowFrame` during a
 * rotation must use it instead of the `useWindowDimensions`-keyed
 * `useOrientationInsets`, which still carries the previous orientation's values
 * for those frames.
 * @param frame - Latest trusted native frame, or `null`.
 * @returns Insets for the frame's orientation, or `null` to fall back.
 */
export const useNativeFrameInsets = (frame: null | WindowFrame): EdgeInsets | null =>
  useSyncExternalStore(subscribeToInsetsCache, () =>
    frame === null ? null : getInsetsForOrientation(frame.width, frame.height),
  )
