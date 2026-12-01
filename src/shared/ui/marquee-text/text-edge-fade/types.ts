import { type ReactNode } from 'react'
import { type LayoutChangeEvent, type StyleProp, type ViewStyle } from 'react-native'

export interface EdgeFadeContainerProps {
  children: ReactNode
  /** Callback ref to the container node (web DOM guards attach listeners to it). */
  containerRef?: (instance: unknown) => void
  /**
   * Style for the masked content node. Native applies it to `MaskedView` when
   * enabled and to a plain wrapper otherwise; web always applies it to an inner
   * wrapper. Lets a consumer keep the masked row full-width while the outer
   * container centres it.
   */
  contentStyle?: StyleProp<ViewStyle>
  /** Whether the consumer opted into the edge treatment at all (static per call site). */
  enabled: boolean
  /** Whether the text currently overflows and the trailing edge must fade. */
  fading: boolean
  /**
   * Plain-JS container measurement, used where the Reanimated worklet onLayout
   * never dispatches (see text-edge-fade/index.native).
   */
  fallbackOnLayout?: (event: LayoutChangeEvent) => void
  onLayout?: (event: LayoutChangeEvent) => void
  style?: StyleProp<ViewStyle>
  testID?: string
}
