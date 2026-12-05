import { type ReactNode, useCallback, useEffect } from 'react'
import { type ColorValue, DeviceEventEmitter, PixelRatio, StyleSheet, View } from 'react-native'
import { recordInsets } from '../layout/lib/insetsCache'
import { useFrameInsets } from '../layout/lib/useFrameInsets'
import { useOrientationInsets } from '../layout/lib/useOrientationInsets'
import { useTheme } from '../theme/ThemeContext/useTheme'
import { acquireInsetSyncNativeView } from './acquireInsetSyncNativeView'
import { INSET_SYNC_TOP_LEFT_RIGHT_EDGES, type InsetSyncEdge } from './edges'
import { INSET_SYNC_EVENT_NAME, INSET_SYNC_FRAME_EVENT_NAME } from './events'
import { filterByEdges, toNativePixels } from './paddingDomains'
import { recordEarlyFrame } from './recordEarlyFrame'
import { type NativeInsetsPayload, type PaddingInsets } from './types'

const NativeInsetSyncView = acquireInsetSyncNativeView()

export interface InsetSyncViewProps {
  backgroundColor?: ColorValue
  children?: ReactNode
  debugLogging?: boolean
  edges?: InsetSyncEdge[]
}

/**
 * Safe-area wrapper for the full-screen roots. The padding comes from the
 * TRUSTED NATIVE FRAME: `useFrameInsets()` reads the frame and the cache slot of
 * the frame's own orientation from one store snapshot, so the padding and every
 * `useNativeWindowFrame` consumer flip in the same commit. Two native device
 * events feed that store: the EARLY frame-only `onFrameChanged`
 * (config-change, +0 ms, no insets in the payload) flips the frame alone, so
 * the padding commits from the cached slot of the target orientation before the
 * first drawn frame; the `onInsetsChanged` dispatch writes the frame and its
 * slot in one notification and stays authoritative. `useOrientationInsets()`
 * only seeds and backs it up when the bridge is absent (iOS/web) or the
 * orientation was never visited.
 * The native view emits the insets as a `ReactContext.emitDeviceEvent`
 * (`RCTDeviceEventEmitter`, see `events.ts`) device event: a Fabric view event
 * rides the UI-frame event beat and lags ~1 s after a rotation, this one ~10 ms.
 * The committed Yoga padding carries the top and both laterals, so Yoga
 * measures the content at the inset edge at rest; the native view places its
 * single child at that same box on dispatch, traversal and commit. Without the
 * module (iOS/web) nothing is placed; the event still feeds the cache.
 * @param root0 - Component props.
 * @param root0.backgroundColor - Strip color; defaults to the theme background.
 * @param root0.children - Screen content.
 * @param root0.debugLogging - Native per-dispatch logging.
 * @param root0.edges - Insets the wrapper pads and the native view places.
 */
export const InsetSyncView = ({
  backgroundColor,
  children,
  debugLogging = false,
  edges = INSET_SYNC_TOP_LEFT_RIGHT_EDGES,
}: InsetSyncViewProps) => {
  const { currentTheme } = useTheme()
  const hookInsets = useOrientationInsets()
  // The trusted native frame and the insets of ITS OWN orientation are one store
  // snapshot: the wrapper's padding and every `useNativeWindowFrame` consumer
  // (the playlist hero, its play pill) therefore flip in the SAME commit. A
  // local event overlay would commit the padding on a separate update from the
  // frame and re-introduce the two-step re-layout on rotation.
  const frameInsets = useFrameInsets()
  const insets = frameInsets ?? hookInsets

  // The wrapper paints the padded region and the lateral strips with the page
  // color: the theme by default, the artwork palette on the playlist page.
  const appliedInsets = filterByEdges(insets, edges)
  const frameStyle = [
    styles.fill,
    {
      backgroundColor: backgroundColor ?? currentTheme.background,
      paddingLeft: appliedInsets.left,
      paddingRight: appliedInsets.right,
      paddingTop: appliedInsets.top,
    },
  ]

  // The native event reads WindowInsets in raw pixels; the cache stores dp, so
  // the payload — edges and frame — is divided by the pixel ratio.
  const handleNativeInsets = useCallback(
    (payload: NativeInsetsPayload) => {
      const scale = PixelRatio.get()
      const dpInsets: PaddingInsets = {
        left: payload.left / scale,
        right: payload.right / scale,
        top: payload.top / scale,
      }

      // The event has no bottom edge; keep the safe-area delivery's value. A
      // synthesized zero would shift every consumer reading the shared cache.
      recordInsets(
        { ...dpInsets, bottom: hookInsets.bottom },
        payload.frameWidth / scale,
        payload.frameHeight / scale,
        'native-event',
      )
    },
    [hookInsets.bottom],
  )

  useEffect(() => {
    if (!NativeInsetSyncView) return

    const insetsSub = DeviceEventEmitter.addListener(INSET_SYNC_EVENT_NAME, handleNativeInsets)
    // The early frame-only event flips the store alone (no insets in the
    // payload), so the padding commits from the cached slot of the target
    // orientation before the first drawn frame.
    const frameSub = DeviceEventEmitter.addListener(INSET_SYNC_FRAME_EVENT_NAME, recordEarlyFrame)

    return () => {
      insetsSub.remove()
      frameSub.remove()
    }
  }, [handleNativeInsets])

  if (!NativeInsetSyncView) return <View style={frameStyle}>{children}</View>

  return (
    <NativeInsetSyncView
      edges={edges}
      style={frameStyle}
      debugLogging={debugLogging}
      paddingInsets={toNativePixels(appliedInsets)}
    >
      <View style={styles.fill}>{children}</View>
    </NativeInsetSyncView>
  )
}

const styles = StyleSheet.create({ fill: { flex: 1 } })
