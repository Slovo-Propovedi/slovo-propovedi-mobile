import { StatusBar } from 'expo-status-bar'
import { StyleSheet } from 'react-native'
import { GestureDetector } from 'react-native-gesture-handler'
import Animated, { useAnimatedStyle } from 'react-native-reanimated'
import { getGlassFill } from 'shared/ui'
import { getEffectiveKeyboardLift, keyboardBottomInsetSv } from 'shared/ui/layout'
import { useTheme } from 'shared/ui/theme'
import { resolveArtworkBlurhash } from '../../lib/resolveArtworkBlurhash'
import { useFullscreenContentMount } from '../../model/useFullscreenContentMount'
import { FullscreenContent } from '../FullscreenContent/FullscreenContent'
import { type ContainerViewProps } from './ContainerViewProps'
import { PersistentCover } from './PersistentCover'
import { PlayerBackdropSurface } from './PlayerBackdropSurface'

export const ContainerView = ({
  audio,
  backdropCrossfadeStyle,
  closeFullscreen,
  containerStyle,
  currentTheme,
  expanded,
  fullStyle,
  isExpandedSettled = true,
  onAddToPlaylist,
  onLayout,
  onPreMountConsumed,
  panGesture,
  playlist,
  preMounted,
  progress,
  restingContainerStyle,
  sheetVisibilityStyle,
  style,
  styles,
  tabBarHeight,
}: ContainerViewProps) => {
  // FullscreenContent stays mounted through the collapse animation so the exit
  // fade is visible, then unmounts to stop its per-tick re-render storm (Issue #100).
  const isFullscreenContentMounted = useFullscreenContentMount(
    expanded,
    preMounted,
    onPreMountConsumed,
  )
  const { isLight } = useTheme()
  // The collapsed container doubles as the mini overlay under the pill, so it
  // follows the keyboard with the rest of the bottom chrome. At fullscreen the
  // shift is zero: the keyboard is irrelevant for the full-window sheet.
  const keyboardLiftStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: expanded ? 0 : getEffectiveKeyboardLift(keyboardBottomInsetSv.value) },
    ],
  }))
  const blurhash = resolveArtworkBlurhash(audio, playlist)

  return (
    <GestureDetector gesture={panGesture}>
      <Animated.View
        onLayout={onLayout}
        // Fullscreen-only layer: at rest the container sits above the mini pill
        // in the web paint order (the pill's parent layer carries a transform,
        // making its zIndex local to that stacking context) and would swallow
        // pill taps. Must be the PROP, not a style key — docs/features/web.md.
        pointerEvents={expanded ? 'auto' : 'none'}
        style={[
          styles.container,
          // containerStyle (animated) wins at the NATIVE level for live animation
          // (Reanimated applies above static styles — round-3 law).
          // restingContainerStyle AFTER it wins at the SHADOW-TREE level (array
          // resolution is last-wins) — so the shadow tree always carries the correct
          // React-committed resting geometry; any Yoga relayout re-writes CORRECT
          // values instead of stale attach-era ones. This is the Issue #63
          // root-cause neutralization (Layer 6). Also doubles as the fallback if
          // the animated layer never attaches. During a morph the hook feeds the
          // SETTLED (start) state here — never the destination a frame early.
          //
          // Consumer `style` must NOT carry geometry keys (top/bottom/left/width/height):
          // enforced by NonGeometricStyle type (Issue #63 invariant).
          //
          // The root carries no background and no opacity: the sheet's layers are
          // gated individually below so the persistent cover stays mounted and
          // visible at the collapsed rest (clipped to the pill shape).
          containerStyle,
          restingContainerStyle,
          style,
          keyboardLiftStyle,
        ]}
      >
        <Animated.View
          style={[
            styles.backgroundContainer,
            sheetVisibilityStyle,
            { backgroundColor: getGlassFill(isLight) },
          ]}
        >
          {/* Blurhash artwork layer crossfades over the translucent pill-glass
              base across the WHOLE flight (linear, no threshold jump). The
              playlist hash covers sermons whose own hash is absent. */}
          <Animated.View style={[styles.backgroundContainer, backdropCrossfadeStyle]}>
            <PlayerBackdropSurface blurhash={blurhash} fallbackColor={currentTheme.surface} />
          </Animated.View>
        </Animated.View>
        <PersistentCover
          audio={audio}
          blurhash={blurhash}
          progress={progress}
          tabBarHeight={tabBarHeight}
          backgroundColor={playlist?.cover?.primaryColor ?? undefined}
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
  )
}
