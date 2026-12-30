import { type ReactNode, useCallback, useRef } from 'react'
import { type StyleProp, View, type ViewStyle } from 'react-native'
import { type ExpandFlightGeometry, ExpandFlightProvider } from '../../model/expandFlightContext'

/**
 * The player root view plus the shared expand-flight geometry scope, so the
 * container, cover and pill content read the exact same pre-paint channels. The
 * root fills the window (absoluteFill inside the fullscreen tabs container), so
 * the container and glass can lay out once at fullscreen size with no
 * per-frame measurement. Every pose worklet derives its flight geometry from
 * these channels on the same per-frame source (no cached mirror value). A
 * one-shot static `onLayout` fires the post-attach cold-start heal tick (and
 * again when the recovery-key remount re-attaches).
 * @param root0 - Scope props.
 * @param root0.children - Player layers.
 * @param root0.geometry - Shared flight geometry channels from `useExpandAnimation`.
 * @param root0.onAttach - Optional one-shot tick fired when this root attaches.
 * @param root0.style - Recovery overlay style (also carries the tuck z-index).
 */
export const ExpandFlightScope = ({
  children,
  geometry,
  onAttach,
  style,
}: {
  children: ReactNode
  geometry: ExpandFlightGeometry
  onAttach?: () => void
  style?: StyleProp<ViewStyle>
}) => {
  const hasAttachedRef = useRef(false)
  const handleLayout = useCallback(() => {
    if (hasAttachedRef.current) return
    hasAttachedRef.current = true
    onAttach?.()
  }, [onAttach])

  return (
    <ExpandFlightProvider value={geometry}>
      <View style={style} onLayout={handleLayout}>
        {children}
      </View>
    </ExpandFlightProvider>
  )
}
