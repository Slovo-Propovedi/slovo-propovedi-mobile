import { type ReactNode } from 'react'
import { type StyleProp, type ViewStyle } from 'react-native'
import { type AnimatedStyle } from 'react-native-reanimated'
import { type PressableButtonProps } from '../pressable-button/PressableButton'
import { type BlurTargetRef } from './blurTargets'

export interface GlassIslandProps {
  /** Hides the island's subtree from assistive tech, including the hidden close slot. */
  accessibilityElementsHidden?: boolean
  /** Accessible name of the pressable host; pair it with `onPress`. */
  accessibilityLabel?: string
  /** Role of the pressable host (default 'button'); pass 'link' on web when it contains a button. */
  accessibilityRole?: PressableButtonProps['accessibilityRole']
  animatedStyle?: StyleProp<AnimatedStyle<ViewStyle>>
  /**
   * Fixed blur-band box of the glass surface (see `GlassSurface`): passed by
   * shells that resize per frame so the BlurView never resizes mid-morph.
   */
  blurSize?: { height: number; width: number }
  /** Explicit backdrop; `undefined` inherits the provider, `null` opts out of it. */
  blurTarget?: BlurTargetRef | null
  children: ReactNode
  /** Native D-pad: whether the pressable host may take focus. */
  focusable?: boolean
  /** Native D-pad: ask the engine to focus the pressable host once. */
  hasTVPreferredFocus?: boolean
  hostStyle?: StyleProp<ViewStyle>
  importantForAccessibility?: 'auto' | 'no-hide-descendants' | 'no' | 'yes'
  isLight: boolean
  /** Native D-pad: explicit next-focus routes of the pressable host. */
  nextFocusDown?: number
  nextFocusLeft?: number
  nextFocusRight?: number
  nextFocusUp?: number
  /** Native focus report of the pressable host. */
  onBlur?: PressableButtonProps['onBlur']
  /** Native focus report of the pressable host. */
  onFocus?: PressableButtonProps['onFocus']
  onKeyDown?: (event: unknown) => void
  onPress?: () => void
  pointerEvents?: 'auto' | 'box-none' | 'box-only' | 'none'
  /** Paints the shared glass surface; false is a transparent host over an ancestor substrate. */
  showGlass?: boolean
  /** Web: explicit tab stop of the pressable host (-1 removes it from Tab). */
  tabIndex?: -1 | 0
}
