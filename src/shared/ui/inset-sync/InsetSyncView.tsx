import { type ReactNode, useCallback, useRef, useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { recordInsets } from '../layout/lib/insetsCache'
import { acquireInsetSyncNativeView } from './acquireInsetSyncNativeView'
import { INSET_SYNC_TOP_LEFT_RIGHT_EDGES, type InsetSyncEdge } from './edges'
import { type InsetSyncEvent, type PaddingInsets } from './types'

const ZERO_INSETS: PaddingInsets = { left: 0, right: 0, top: 0 }

const NativeInsetSyncView = acquireInsetSyncNativeView()

export interface InsetSyncViewProps {
  children?: ReactNode
  debugLogging?: boolean
  edges?: InsetSyncEdge[]
}

const isSameInsets = (current: PaddingInsets, next: PaddingInsets) =>
  current.top === next.top && current.left === next.left && current.right === next.right

/**
 * Native first-frame bridge for the top/lateral safe-area insets on Android.
 *
 * At rest the content is positioned by the JS paddings the screens apply from
 * the per-orientation cache (`useOrientationInsets`): Fabric children are laid
 * out by Yoga and ignore a parent's native padding. The native view applies the
 * same values synchronously during the system dispatch, covering the frames
 * between the window relayout and the JS commit; that commit then lands the
 * root padding with the same values, so the handoff never doubles the inset.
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
  const [paddingInsets, setPaddingInsets] = useState(ZERO_INSETS)
  const paddingInsetsRef = useRef(ZERO_INSETS)

  // The event carries the values the native view already applied synchronously.
  // It is also the earliest correct source for the per-orientation cache: the
  // native dispatch lands ~40 ms after the flip, long before safe-area-context
  // delivers the same values, so the JS root padding follows on the next render.
  // Echoing the values back as a prop keeps the padding across JS commits; the
  // ref keeps the callback stable and stops a repeated event from re-rendering.
  const handleInsetsChanged = useCallback(({ nativeEvent }: InsetSyncEvent) => {
    const next = { left: nativeEvent.left, right: nativeEvent.right, top: nativeEvent.top }

    recordInsets(
      { ...next, bottom: 0 },
      nativeEvent.frameWidth,
      nativeEvent.frameHeight,
      'native-event',
    )

    if (isSameInsets(paddingInsetsRef.current, next)) return

    paddingInsetsRef.current = next
    setPaddingInsets(next)
  }, [])

  if (!NativeInsetSyncView) return <View style={styles.fill}>{children}</View>

  return (
    <NativeInsetSyncView
      edges={edges}
      style={styles.fill}
      debugLogging={debugLogging}
      paddingInsets={paddingInsets}
      onInsetsChanged={handleInsetsChanged}
    >
      {children}
    </NativeInsetSyncView>
  )
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
})
