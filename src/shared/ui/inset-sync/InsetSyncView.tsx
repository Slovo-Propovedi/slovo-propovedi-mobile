import { type ReactNode, useCallback, useEffect } from 'react'
import { PixelRatio, StyleSheet, View } from 'react-native'
import { recordInsets } from '../layout/lib/insetsCache'
import { useOrientationInsets } from '../layout/lib/useOrientationInsets'
import { acquireInsetSyncNativeView } from './acquireInsetSyncNativeView'
import { INSET_SYNC_TOP_LEFT_RIGHT_EDGES, type InsetSyncEdge } from './edges'
import { type InsetSyncEvent, type PaddingInsets } from './types'

const NativeInsetSyncView = acquireInsetSyncNativeView()

export interface InsetSyncViewProps {
  children?: ReactNode
  debugLogging?: boolean
  edges?: InsetSyncEdge[]
}

/**
 * Native padding lives in the raw-px domain, the style padding in dp.
 * @param value - Padding size in dp.
 */
const toPixels = (value: number) => Math.round(value * PixelRatio.get())

/**
 * Safe-area wrapper for the full-screen roots: the single owner of the
 * top/lateral Yoga padding on every platform.
 *
 * The padding comes from `useOrientationInsets()`, so rest positioning uses the
 * per-orientation cache and is applied by `paddingTop`/`paddingLeft`/
 * `paddingRight` — Yoga lays the children against it. On Android the native
 * view additionally exposes that committed padding to Kotlin through
 * `paddingInsets` (in pixels): the dispatch shifts the direct children by
 * `WindowInsets - reference` for the few frames before the dimension commit,
 * then the commit's Yoga relayout overwrites the shift with the same target
 * position. That is why the wrapper is the reference, not just a bridge.
 *
 * The event is still a trusted early source for the cache: it carries raw
 * pixels while the cache is a dp domain, so values are converted here. On other
 * platforms (and without the module) the plain View carries the same padding.
 * @param root0 - Component props.
 * @param root0.children - Screen content.
 * @param root0.debugLogging - Native per-dispatch logging.
 * @param root0.edges - Insets the wrapper pads and the native view shifts.
 */
export const InsetSyncView = ({
  children,
  debugLogging = false,
  edges = INSET_SYNC_TOP_LEFT_RIGHT_EDGES,
}: InsetSyncViewProps) => {
  const insets = useOrientationInsets()
  const { left, right, top } = insets
  const paddingStyle = {
    paddingLeft: edges.includes('left') ? left : 0,
    paddingRight: edges.includes('right') ? right : 0,
    paddingTop: edges.includes('top') ? top : 0,
  }
  // The native view compares the dispatched insets against this committed
  // padding, so it must be the same filtered value the style carries.
  const referenceInsets: PaddingInsets = {
    left: toPixels(paddingStyle.paddingLeft),
    right: toPixels(paddingStyle.paddingRight),
    top: toPixels(paddingStyle.paddingTop),
  }

  // PROTOTYPE telemetry: the hook's dp values and the px payload sent to Kotlin.
  useEffect(() => {
    console.log(
      `[INSETSYNC][JS] wrapper insets(dp)=(${left},${top},${right}) ` +
        `reference(px)=(${referenceInsets.left},${referenceInsets.top},${referenceInsets.right})`,
    )
  }, [left, top, right, referenceInsets.left, referenceInsets.top, referenceInsets.right])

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

  if (!NativeInsetSyncView) return <View style={[styles.fill, paddingStyle]}>{children}</View>

  return (
    <NativeInsetSyncView
      edges={edges}
      debugLogging={debugLogging}
      paddingInsets={referenceInsets}
      style={[styles.fill, paddingStyle]}
      onInsetsChanged={handleInsetsChanged}
    >
      {children}
    </NativeInsetSyncView>
  )
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
})
