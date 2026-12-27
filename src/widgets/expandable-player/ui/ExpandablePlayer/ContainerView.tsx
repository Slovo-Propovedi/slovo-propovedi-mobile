import { GestureDetector } from 'react-native-gesture-handler'
import Animated from 'react-native-reanimated'
import { FullscreenTvFocusProviderRoot } from '../FullscreenContent/FullscreenFocusScope'
import { useFullscreenOverlayOpen } from '../FullscreenContent/useFullscreenOverlayOpen'
import { ContainerGlassLayer } from './ContainerGlassLayer'
import { ContainerLayers } from './ContainerLayers'
import { type ContainerViewProps } from './ContainerViewProps'

export const ContainerView = (props: ContainerViewProps) => {
  const {
    containerStyle,
    expanded,
    fullScreenHeight,
    panGesture,
    restingTransformStyle,
    screenWidth,
    style,
    styles,
  } = props
  const hasOpenOverlay = useFullscreenOverlayOpen()
  // Both layers are laid out at the fullscreen box from the committed window
  // geometry and mapped to the pill/sheet by the same transform (parent viewport
  // fills the window: ExpandFlightScope's recoveryOverlay is absoluteFill).
  const boxStyle = {
    height: fullScreenHeight,
    left: 0,
    position: 'absolute' as const,
    top: 0,
    width: screenWidth,
  }

  return (
    <>
      <ContainerGlassLayer {...props} />
      <GestureDetector gesture={panGesture}>
        <Animated.View
          // Fullscreen-only layer: at rest the container sits above the mini pill
          // in the web paint order and must let pill taps through; the persistent
          // transport is its one interactive child at the collapsed rest.
          pointerEvents={expanded ? 'auto' : 'box-none'}
          style={[
            styles.container,
            boxStyle,
            // containerStyle (animated) wins at the NATIVE level for live
            // animation; restingTransformStyle AFTER it wins at the SHADOW-TREE
            // level (array resolution is last-wins) so Yoga relayouts re-write
            // the settled resting transform instead of stale attach-era values
            // (Issue #63). During a morph the hook feeds the SETTLED (start)
            // state here — never the destination a frame early.
            //
            // Consumer `style` must NOT carry geometry/transform keys: enforced
            // by NonGeometricStyle type (Issue #63 invariant).
            //
            // The root carries no background and no opacity: the single glass
            // substrate lives in ContainerGlassLayer below, and the persistent
            // cover stays mounted and visible at the collapsed rest.
            containerStyle,
            restingTransformStyle,
            style,
          ]}
        >
          <FullscreenTvFocusProviderRoot isExpanded={expanded} hasOpenOverlay={hasOpenOverlay}>
            <ContainerLayers {...props} />
          </FullscreenTvFocusProviderRoot>
        </Animated.View>
      </GestureDetector>
    </>
  )
}
