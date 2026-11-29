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
   * The wrapper's applied insets in raw pixels, edges-filtered, passed on every
   * commit that changes them. The native placement target stays the last
   * dispatched WindowInsets — these values are the "a commit landed" trigger and
   * are logged under `debugLogging`: `OnViewDidUpdateProps` re-places the content
   * child after the commit's Yoga layout restored the full box (the committed
   * Yoga padding carries the top only; the laterals are native-owned).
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
