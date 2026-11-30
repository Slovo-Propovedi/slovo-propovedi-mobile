import { type ReactNode } from 'react'
import { type StyleProp, type ViewStyle } from 'react-native'

/**
 * Payload of the native insets device event: the applied insets and the
 * emitting view's frame, all in raw pixels. The event name lives in
 * `events.ts` and the emission in `InsetSyncView.kt`.
 */
export interface NativeInsetsPayload extends PaddingInsets {
  frameHeight: number
  frameWidth: number
}

/** Props of the native `InsetSyncView` as resolved through `requireNativeView`. */
export interface NativeInsetSyncViewProps {
  children?: ReactNode
  debugLogging?: boolean
  edges?: string[]
  /**
   * The wrapper's applied insets in raw pixels, edges-filtered, passed on every
   * commit that changes them. The native placement target stays the last
   * dispatched WindowInsets — these values are the "a commit landed" trigger:
   * `OnViewDidUpdateProps` re-places the content child after the commit's Yoga
   * layout restored the full box (the committed Yoga padding carries the top
   * only; the laterals are native-owned).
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
