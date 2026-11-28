import { type ReactNode } from 'react'
import { StyleSheet, View } from 'react-native'
import { acquireInsetSyncNativeView } from './acquireInsetSyncNativeView'

const NativeInsetSyncView = acquireInsetSyncNativeView()

export interface InsetSyncViewProps {
  children?: ReactNode
  debugLogging?: boolean
}

// Stage-1 prototype wrapper: on Android it renders the native InsetSyncView, which
// applies WindowInsets as its own padding synchronously during the system dispatch.
// Everywhere else (and when the native module is missing) it is a layout-transparent
// passthrough so the tree stays valid. Availability is resolved once per JS runtime.
export const InsetSyncView = ({ children, debugLogging = false }: InsetSyncViewProps) => {
  if (!NativeInsetSyncView) return <View style={styles.fill}>{children}</View>

  return (
    <NativeInsetSyncView style={styles.fill} debugLogging={debugLogging}>
      {children}
    </NativeInsetSyncView>
  )
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
})
