import { type ReactNode, useCallback, useEffect, useState } from 'react'
import { type ColorValue, DeviceEventEmitter, PixelRatio, StyleSheet, View } from 'react-native'
import { recordInsets } from '../layout/lib/insetsCache'
import { areSameInsets } from '../layout/lib/insetsCacheDedupe'
import { useOrientationInsets } from '../layout/lib/useOrientationInsets'
import { useTheme } from '../theme/ThemeContext/useTheme'
import { acquireInsetSyncNativeView } from './acquireInsetSyncNativeView'
import { INSET_SYNC_TOP_LEFT_RIGHT_EDGES, type InsetSyncEdge } from './edges'
import { INSET_SYNC_EVENT_NAME } from './events'
import {
  filterByEdges,
  isSamePaddingInsets,
  toNativePixels,
  withZeroBottom,
} from './paddingDomains'
import { type NativeInsetsPayload, type PaddingInsets } from './types'

const NativeInsetSyncView = acquireInsetSyncNativeView()

export interface InsetSyncViewProps {
  backgroundColor?: ColorValue
  children?: ReactNode
  debugLogging?: boolean
  edges?: InsetSyncEdge[]
}

/**
 * Safe-area wrapper for the full-screen roots. The padding is EVENT-FIRST: the
 * native device event is read synchronously at its own frame, so it wins the
 * first commit after a rotation; `useOrientationInsets()` seeds and backs it up,
 * dropping the event overlay once the hook matches.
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
  const [eventInsets, setEventInsets] = useState<null | PaddingInsets>(null)
  const insets = eventInsets ?? hookInsets

  // The hook caught up: drop the event overlay so later hook-only changes apply.
  // A render-phase adjustment drops the derived state before the commit.
  if (
    eventInsets !== null &&
    areSameInsets(withZeroBottom(eventInsets), withZeroBottom(filterByEdges(hookInsets, edges)))
  )
    setEventInsets(null)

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

      const next = filterByEdges(dpInsets, edges)
      setEventInsets(previous => {
        if (previous !== null && isSamePaddingInsets(previous, next)) return previous

        return next
      })
    },
    [edges, hookInsets.bottom],
  )

  useEffect(() => {
    if (!NativeInsetSyncView) return

    const subscription = DeviceEventEmitter.addListener(INSET_SYNC_EVENT_NAME, handleNativeInsets)

    return () => subscription.remove()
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
