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
  paddingInsets?: PaddingInsets
  style?: StyleProp<ViewStyle>
}

/** Top and lateral insets the native view applies and echoes back to JS. */
export interface PaddingInsets {
  left: number
  right: number
  top: number
}
