import { View, type ViewStyle } from 'react-native'
import { getPanelFadeMaskImage } from './panelFadeMask'
import { type PanelEdgeFadeProps } from './types'

// Web has no MaskedView: the container itself carries a CSS alpha mask (RNW
// passes `maskImage` through and prefixes it for WebKit), mirroring the marquee
// edge fade. The stops keep the same end inset and fade band as the native mask.
export const PanelEdgeFade = ({
  children,
  endInset,
  fadeHeight,
  style,
  testID,
}: PanelEdgeFadeProps) => {
  const maskStyle: { maskImage: string } & ViewStyle = {
    maskImage: getPanelFadeMaskImage(endInset, fadeHeight),
  }

  return (
    <View testID={testID} style={[style, maskStyle]}>
      {children}
    </View>
  )
}
