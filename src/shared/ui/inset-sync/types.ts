import { type ReactNode } from 'react'
import { type StyleProp, type ViewStyle } from 'react-native'

/** Event emitted by the native view after every new WindowInsets dispatch. */
export interface InsetSyncEvent {
  nativeEvent: { frameHeight: number; frameWidth: number } & PaddingInsets
}

/** Props of the native `InsetSyncView` as resolved through `requireNativeView`. */
export interface NativeInsetSyncViewProps {
  children?: ReactNode
  debugLogging?: boolean
  edges?: string[]
  onInsetsChanged?: (event: InsetSyncEvent) => void
  /**
   * The wrapper's committed Yoga padding in pixels. DECLARED but never set from
   * JS: the native placement box is computed from the dispatched insets and the
   * view's own size, so the committed padding is not a baseline any more. The
   * prop stays declared to avoid a pointless Kotlin rename/rebuild churn.
   */
  paddingInsets?: PaddingInsets
  style?: StyleProp<ViewStyle>
}

/** Top and lateral insets of the native event, in raw pixels. */
export interface PaddingInsets {
  left: number
  right: number
  top: number
}
