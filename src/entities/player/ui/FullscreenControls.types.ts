import { type Ref } from 'react'
import {
  type ColorValue,
  type OpaqueColorValue,
  type PressableProps,
  type ViewInstance,
  type ViewProps,
  type ViewStyle,
} from 'react-native'
import { type AnimatedStyle } from 'react-native-reanimated'

/** Persistent-transport customisation threaded into the fullscreen trio. */
export interface FullscreenTransportChrome {
  buttonColor?: OpaqueColorValue | string
  buttonHitSlop?: PressableProps['hitSlop']
  iconColorStyle?: AnimatedStyle<{ color?: ColorValue }>
  slot?: Partial<Record<'next' | 'play' | 'prev', FullscreenTransportSlotConfig>>
}

/** Optional layer/button overrides for one persistent transport slot. */
export interface FullscreenTransportSlotConfig {
  accessibilityElementsHidden?: boolean
  importantForAccessibility?: ViewProps['importantForAccessibility']
  inert?: boolean
  layerHitSlop?: PressableProps['hitSlop']
  layerRef?: Ref<ViewInstance>
  layerStyle?: AnimatedStyle<ViewStyle>
  pointerEvents?: ViewProps['pointerEvents']
}
