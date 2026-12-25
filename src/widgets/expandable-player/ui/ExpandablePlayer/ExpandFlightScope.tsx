import { type ReactNode } from 'react'
import { type StyleProp, View, type ViewStyle } from 'react-native'
import { type ExpandFlightGeometry, ExpandFlightProvider } from '../../model/expandFlightContext'

/**
 * The player root view plus the shared expand-flight geometry scope, so the
 * container, cover and pill content read the exact same pre-paint channels.
 * @param root0 - Scope props.
 * @param root0.children - Player layers.
 * @param root0.geometry - Shared flight geometry channels from `useExpandAnimation`.
 * @param root0.style - Recovery overlay style (also carries the tuck z-index).
 */
export const ExpandFlightScope = ({
  children,
  geometry,
  style,
}: {
  children: ReactNode
  geometry: ExpandFlightGeometry
  style?: StyleProp<ViewStyle>
}) => (
  <ExpandFlightProvider value={geometry}>
    <View style={style}>{children}</View>
  </ExpandFlightProvider>
)
