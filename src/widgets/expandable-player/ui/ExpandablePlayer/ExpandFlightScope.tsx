import { type ReactNode, useCallback, useRef } from 'react'
import { type StyleProp, View, type ViewStyle } from 'react-native'
import { useDerivedValue } from 'react-native-reanimated'
import { type ExpandFlightGeometry, ExpandFlightProvider } from '../../model/expandFlightContext'
import { ExpandFlightDerivedProvider } from './expandFlightDerivedContext'
import { getExpandArtworkFlightFromChannels } from './getExpandArtworkFlightFromChannels'
import { getExpandTitleFlightFromChannels } from './getExpandTitleFlightFromChannels'
import { getExpandTransportFlightFromChannels } from './getExpandTransportFlightFromChannels'

/**
 * The player root view plus the shared expand-flight geometry scope, so the
 * container, cover and pill content read the exact same pre-paint channels. The
 * root fills the window (absoluteFill inside the fullscreen tabs container), so
 * the container and glass can lay out once at fullscreen size with no
 * per-frame measurement. The channel-only flight geometries are cached once per
 * geometry change (never per progress frame) and shared with every pose
 * worklet. A one-shot static `onLayout` fires the post-attach cold-start heal
 * tick (and again when the recovery-key remount re-attaches).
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
  const {
    barProgress,
    contentWidthShared,
    fontScaleShared,
    fullScreenHeightShared,
    leftInsetShared,
    rightInsetShared,
    screenWidthShared,
    tabBarHeightShared,
    topInsetShared,
    wideBottomInsetShared,
  } = geometry
  const derived = useDerivedValue(() => {
    // Reference every shared geometry channel so the mapper re-runs only on
    // a geometry change (rotation, resize, bar morph), never per progress frame.
    void [
      barProgress.value,
      contentWidthShared.value,
      fontScaleShared.value,
      fullScreenHeightShared.value,
      leftInsetShared.value,
      rightInsetShared.value,
      screenWidthShared.value,
      tabBarHeightShared.value,
      topInsetShared.value,
      wideBottomInsetShared.value,
    ]

    return {
      artwork: getExpandArtworkFlightFromChannels(geometry),
      title: getExpandTitleFlightFromChannels(geometry),
      transport: getExpandTransportFlightFromChannels(geometry),
    }
  }, [geometry])
  const handleLayout = useCallback(() => {
    if (hasAttachedRef.current) return
    hasAttachedRef.current = true
    onAttach?.()
  }, [onAttach])

  return (
    <ExpandFlightProvider value={geometry}>
      <ExpandFlightDerivedProvider value={derived}>
        <View style={style} onLayout={handleLayout}>
          {children}
        </View>
      </ExpandFlightDerivedProvider>
    </ExpandFlightProvider>
  )
}
