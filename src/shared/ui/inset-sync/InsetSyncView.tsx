import { type ReactNode } from 'react'
import { StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { acquireInsetSyncNativeView } from './acquireInsetSyncNativeView'
import { INSET_SYNC_TOP_LEFT_RIGHT_EDGES, type InsetSyncEdge } from './edges'

const NativeInsetSyncView = acquireInsetSyncNativeView()

export interface InsetSyncViewProps {
  children?: ReactNode
  debugLogging?: boolean
  edges?: InsetSyncEdge[]
}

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
 * the dispatch, so the first frame after a rotation is already inset; the JS
 * side only selects the edges. Everywhere else the fallback pads from the live
 * safe-area delivery.
 * @param root0 - Component props.
 * @param root0.children - Screen content.
 * @param root0.debugLogging - Native per-dispatch logging.
 * @param root0.edges - Insets the native view applies as layout margins.
 */
export const InsetSyncView = ({
  children,
  debugLogging = false,
  edges = INSET_SYNC_TOP_LEFT_RIGHT_EDGES,
}: InsetSyncViewProps) => {
  if (!NativeInsetSyncView) return <FallbackInsetView edges={edges}>{children}</FallbackInsetView>

  return (
    <NativeInsetSyncView edges={edges} style={styles.fill} debugLogging={debugLogging}>
      {children}
    </NativeInsetSyncView>
  )
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
})
