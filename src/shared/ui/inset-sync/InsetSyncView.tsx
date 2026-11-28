import { type ReactNode, useCallback, useRef, useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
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

// Non-Android fallback (iOS, web, a build without the native module): the same
// edges are applied from the live safe-area delivery. It is deliberately not a
// cache — the retired JS top/lateral pipeline carried the lag this view removes.
const FallbackInsetView = ({
  children,
  edges,
}: {
  children?: ReactNode
  edges: InsetSyncEdge[]
}) => {
  const insets = useSafeAreaInsets()

  return (
    <View
      style={[
        styles.fill,
        {
          paddingLeft: edges.includes('left') ? insets.left : 0,
          paddingRight: edges.includes('right') ? insets.right : 0,
          paddingTop: edges.includes('top') ? insets.top : 0,
        },
      ]}
    >
      {children}
    </View>
  )
}

/**
 * Sole top/lateral padding authority for the below-status-bar screens. On
 * Android the native view applies the system WindowInsets synchronously during
 * the dispatch, so the first frame after a rotation is already inset. It also
 * emits the values it applied, and they are echoed back as `paddingInsets`
 * here: the native setter re-applies the same padding on the next JS commits,
 * which otherwise reset the view's padding. Everywhere else the fallback pads
 * from the live safe-area delivery.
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
  // Echoing them back as a prop keeps the padding across JS commits; the ref
  // keeps the callback stable and stops a repeated event from re-rendering.
  const handleInsetsChanged = useCallback(({ nativeEvent }: InsetSyncEvent) => {
    const next = { left: nativeEvent.left, right: nativeEvent.right, top: nativeEvent.top }
    if (isSameInsets(paddingInsetsRef.current, next)) return

    paddingInsetsRef.current = next
    setPaddingInsets(next)
  }, [])

  if (!NativeInsetSyncView) return <FallbackInsetView edges={edges}>{children}</FallbackInsetView>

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
