import { StatusBar } from 'expo-status-bar'
import { StyleSheet } from 'react-native'
import { GestureDetector } from 'react-native-gesture-handler'
import Animated from 'react-native-reanimated'
import { resolveArtworkBlurhash } from '../../lib/resolveArtworkBlurhash'
import { useFullscreenContentMount } from '../../model/useFullscreenContentMount'
import { FullscreenContent } from '../FullscreenContent/FullscreenContent'
import { ContainerGlassLayer } from './ContainerGlassLayer'
import { type ContainerViewProps } from './ContainerViewProps'
import { PersistentCover } from './PersistentCover'
import { PersistentTitleBlock } from './PersistentTitleBlock'
import { PlayerEdgeFadesLayer } from './PlayerEdgeFadesLayer'

export const ContainerView = (props: ContainerViewProps) => {
  const {
    audio,
    closeFullscreen,
    containerStyle,
    expanded,
    fullScreenHeight,
    fullStyle,
    isExpandedSettled = false,
    onAddToPlaylist,
    panGesture,
    playlist,
    progress,
    restingTransformStyle,
    screenWidth,
    sheetVisibilityStyle,
    style,
    styles,
    tabBarHeight,
  } = props
  // Pre-mount FullscreenContent for the whole player session (audio + playlist)
  // and keep it mounted across collapses: the expand flip must not pay the
  // heavy mount commit. At the collapsed rest the sheet visibility style hides
  // it (opacity 0) and the container root is pointer-events none. The hook's
  // grace contract is unchanged for a session without a playlist.
  const isFullscreenContentMounted = useFullscreenContentMount(expanded || playlist !== null)
  const blurhash = resolveArtworkBlurhash(audio, playlist)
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
          // in the web paint order (the pill's parent layer carries a transform,
          // making its zIndex local to that stacking context) and would swallow
          // pill taps. Must be the PROP, not a style key — docs/features/web.md.
          pointerEvents={expanded ? 'auto' : 'none'}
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
          <PlayerEdgeFadesLayer progress={progress} />
          <PersistentCover
            audio={audio}
            blurhash={blurhash}
            progress={progress}
            tabBarHeight={tabBarHeight}
            backgroundColor={playlist?.cover?.primaryColor ?? undefined}
          />
          <PersistentTitleBlock
            audio={audio}
            playlist={playlist}
            progress={progress}
            accessible={expanded}
          />
          {expanded && <StatusBar style='light' />}
          {isFullscreenContentMounted && (
            <Animated.View
              pointerEvents='box-none'
              style={[StyleSheet.absoluteFill, sheetVisibilityStyle]}
            >
              <FullscreenContent
                styles={styles}
                progress={progress}
                isExpanded={expanded}
                fullStyle={fullStyle}
                onClose={closeFullscreen}
                onAddToPlaylist={onAddToPlaylist}
                isExpandedSettled={isExpandedSettled}
              />
            </Animated.View>
          )}
        </Animated.View>
      </GestureDetector>
    </>
  )
}
