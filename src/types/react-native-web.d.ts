// react-native-web accepts extra CSS props (e.g. `overscrollBehavior`) that the
// React Native `ViewStyle` typings lack. Declared here so web-only wrappers can
// set them without a banned type assertion.
import 'react-native'

declare module 'react-native' {
  interface ViewStyle {
    // Long-form outline props only: react-native-web deletes the `outline`
    // shorthand in dev validation, the long forms compile to atomic CSS.
    outlineColor?: string
    outlineOffset?: number
    outlineStyle?:
      | 'dashed'
      | 'dotted'
      | 'double'
      | 'groove'
      | 'hidden'
      | 'inset'
      | 'none'
      | 'outset'
      | 'ridge'
      | 'solid'
    outlineWidth?: number
    overscrollBehavior?: 'auto' | 'contain' | 'none'
    touchAction?: 'auto' | 'manipulation' | 'none' | 'pan-x' | 'pan-y'
  }
}
