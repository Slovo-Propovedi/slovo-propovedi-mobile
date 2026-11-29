import { type ReactNode, useCallback, useEffect } from 'react'
import { PixelRatio, StyleSheet, View } from 'react-native'
import { recordInsets } from '../layout/lib/insetsCache'
import { useOrientationInsets } from '../layout/lib/useOrientationInsets'
import { useTheme } from '../theme/ThemeContext/useTheme'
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
 * Safe-area wrapper for the full-screen roots: the single owner of the
 * top/lateral Yoga padding on every platform.
 *
 * The padding comes from `useOrientationInsets()`, so rest positioning uses the
 * per-orientation cache and is applied by `paddingTop`/`paddingLeft`/
 * `paddingRight` — Yoga lays the children against it. On Android the native
 * view additionally places its SINGLE content child at the same padded content
 * box synchronously in `onApplyWindowInsets` and re-places it after every layout
 * traversal, so the first painted frame is already placed (see the native
 * `placeContent`). The container is the only
 * Yoga-managed child of the native view, so the placement can never move an
 * auxiliary view (blur targets, probes) that lives inside it.
 *
 * The event is still a trusted early source for the cache: it carries raw
 * pixels while the cache is a dp domain, so values are converted here. On other
 * platforms (and without the module) the plain View carries the same padding.
 * @param root0 - Component props.
 * @param root0.children - Screen content.
 * @param root0.debugLogging - Native per-dispatch logging.
 * @param root0.edges - Insets the wrapper pads and the native view places.
 */
export const InsetSyncView = ({
  children,
  debugLogging = false,
  edges = INSET_SYNC_TOP_LEFT_RIGHT_EDGES,
}: InsetSyncViewProps) => {
  const { currentTheme } = useTheme()
  const insets = useOrientationInsets()
  const { left, right, top } = insets
  const wrapperStyle = [
    styles.fill,
    // The wrapper paints the theme background so the padded region — and any
    // transient strip vacated while the insets catch up — matches the screens.
    { backgroundColor: currentTheme.background },
    {
      paddingLeft: edges.includes('left') ? left : 0,
      paddingRight: edges.includes('right') ? right : 0,
      paddingTop: edges.includes('top') ? top : 0,
    },
  ]

  // PROTOTYPE telemetry: the hook's dp values the wrapper pads with.
  useEffect(() => {
    console.log(`[INSETSYNC][JS] wrapper insets(dp)=(${left},${top},${right})`)
  }, [left, top, right])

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

  if (!NativeInsetSyncView) return <View style={wrapperStyle}>{children}</View>

  return (
    <NativeInsetSyncView
      edges={edges}
      style={wrapperStyle}
      debugLogging={debugLogging}
      onInsetsChanged={handleInsetsChanged}
    >
      <View style={styles.fill}>{children}</View>
    </NativeInsetSyncView>
  )
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
})
