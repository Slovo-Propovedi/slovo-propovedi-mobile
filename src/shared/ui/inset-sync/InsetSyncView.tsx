import { type ReactNode, useCallback } from 'react'
import { PixelRatio, StyleSheet, View } from 'react-native'
import { recordInsets } from '../layout/lib/insetsCache'
import { acquireInsetSyncNativeView } from './acquireInsetSyncNativeView'
import { INSET_SYNC_TOP_LEFT_RIGHT_EDGES, type InsetSyncEdge } from './edges'
import { type InsetSyncEvent } from './types'

const NativeInsetSyncView = acquireInsetSyncNativeView()

export interface InsetSyncViewProps {
  children?: ReactNode
  debugLogging?: boolean
  edges?: InsetSyncEdge[]
}

/**
 * Native first-frame bridge for the top/lateral safe-area insets on Android.
 *
 * The native view applies the insets synchronously during the system dispatch,
 * covering the frames between the window relayout and the JS commit. It owns no
 * state on the JS side: the event is only a trusted early source for the
 * per-orientation cache (`useOrientationInsets`), and the JS root padding it
 * feeds is the rest-state authority. The event carries raw pixels while the
 * cache is a dp domain, so values are converted at this boundary.
 * On every other platform (and without the module) the wrapper is a layout
 * passthrough — the JS root padding is the only padding there.
 * @param root0 - Component props.
 * @param root0.children - Screen content.
 * @param root0.debugLogging - Native per-dispatch logging.
 * @param root0.edges - Insets the native view applies as padding.
 */
export const InsetSyncView = ({
  children,
  debugLogging = false,
  edges = INSET_SYNC_TOP_LEFT_RIGHT_EDGES,
}: InsetSyncViewProps) => {
  // The native event reads WindowInsets in raw pixels; the cache stores dp
  // (safe-area-context and the screen styles are dp), so the whole payload —
  // edges and frame — is divided by the device pixel ratio here.
  const handleInsetsChanged = useCallback(({ nativeEvent }: InsetSyncEvent) => {
    const scale = PixelRatio.get()

    recordInsets(
      {
        bottom: 0,
        left: nativeEvent.left / scale,
        right: nativeEvent.right / scale,
        top: nativeEvent.top / scale,
      },
      nativeEvent.frameWidth / scale,
      nativeEvent.frameHeight / scale,
      'native-event',
    )
  }, [])

  if (!NativeInsetSyncView) return <View style={styles.fill}>{children}</View>

  return (
    <NativeInsetSyncView
      edges={edges}
      style={styles.fill}
      debugLogging={debugLogging}
      onInsetsChanged={handleInsetsChanged}
    >
      {children}
    </NativeInsetSyncView>
  )
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
})
