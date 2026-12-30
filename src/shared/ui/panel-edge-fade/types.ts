import { type ReactNode } from 'react'
import { type StyleProp, type ViewStyle } from 'react-native'

export interface PanelEdgeFadeProps {
  children: ReactNode
  /** Inset from the container bottom where the fade ends (fully transparent). */
  endInset: number
  /** Height of the vertical fade band above the end inset. */
  fadeHeight: number
  style?: StyleProp<ViewStyle>
  testID?: string
}
