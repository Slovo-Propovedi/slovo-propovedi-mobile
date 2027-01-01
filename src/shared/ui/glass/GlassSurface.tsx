import { LinearGradient } from 'expo-linear-gradient'
import { type ComponentRef, type RefObject } from 'react'
import { Platform, type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native'
import Animated, { type AnimatedStyle } from 'react-native-reanimated'
import { useGlassBlurTarget } from './blurTargetContext'
import { supportsAndroidBackdropBlur } from './blurTargets'
import { createGlassStyles, getGlassFill, getGlassWash, GLASS } from './glass'
import { GlassBlur } from './GlassBlur'
import { getWebGlassStyle } from './webGlass'

/**
 * Frosted-glass background for the floating bottom islands: a backdrop blur
 * under a translucent tinted fill, framed by a 1px hairline rim. Every surface
 * renders this same component, so blur intensity, fill, rim and radius
 * treatment stay identical. It clips its own layers, so a host with overflowing
 * children (the search dropdown) needs no `overflow: 'hidden'`.
 *
 * The live layers render on every platform and keep rendering through morphs —
 * there is no static fallback: a blurred backdrop that stops being blurred and
 * turns into a solid page-coloured slab reads as a hole in the UI.
 *
 * Platform treatment:
 * - iOS: native `BlurView` (tint light/dark), already refractive, under the
 *   shared top-edge sheen.
 * - Web: bypasses `BlurView` for classic glassmorphism — one translucent sheet
 *   that blurs and saturates the backdrop through `backdrop-filter` (standard
 *   and `-webkit-` forms for Safari), framed by a 1px translucent rim. No
 *   shadow, no refraction mask. Web is the reference: live blur always.
 * - Android 12+: real dimezis backdrop blur of the page target published by
 *   `BlurTargetProvider`; without a target (page not laid out, or Android
 *   11 and below) the surface keeps the tint plus the top-edge sheen.
 * @param root0 - Glass surface props.
 * @param root0.blurSize - Fixed blur band box; omit to fill the shell.
 * @param root0.blurSize.height - Fixed band height (dp).
 * @param root0.blurSize.width - Fixed band width (dp).
 * @param root0.blurTarget - Explicit backdrop; `undefined` inherits the
 * provider's target and `null` opts out of it.
 * @param root0.isLight - Active theme; selects the fill, rim and blur tint.
 * @param root0.radius - Corner radius of the hairline rim; matches the host shape.
 * @param root0.radiusStyle - Animated corner-radius override for surfaces whose
 * shape grows with the expand flight.
 */
export const GlassSurface = ({
  blurSize,
  blurTarget,
  isLight,
  radius,
  radiusStyle,
}: {
  /**
   * Fixed size of the backdrop-blur box (anchored to the shell's bottom-left).
   * Surfaces whose shell resizes per frame (the morphing tab island) pass the
   * largest pose here so the expensive BlurView never resizes mid-morph: the
   * shell keeps the true live size and clips the fixed blur band.
   */
  blurSize?: { height: number; width: number }
  blurTarget?: null | RefObject<ComponentRef<typeof View> | null>
  isLight: boolean
  radius: number
  radiusStyle?: StyleProp<AnimatedStyle<ViewStyle>>
}) => {
  const glass = createGlassStyles(isLight, radius)
  const isWeb = Platform.OS === 'web'
  const isAndroid = Platform.OS === 'android'
  const contextTarget = useGlassBlurTarget()
  // `undefined` inherits the provider; an explicit `null` opts out of it.
  const target = blurTarget === undefined ? contextTarget : blurTarget
  // Never ask expo-blur for a native blur without a target: the native view
  // would silently fall back and log a warning on every mount.
  const realBlurTarget =
    isAndroid && supportsAndroidBackdropBlur() && target !== null ? target : null
  const fill = isAndroid
    ? { backgroundColor: getGlassFill(isLight, GLASS.android.fillAlphaBoost) }
    : glass.fill

  return (
    <Animated.View
      pointerEvents='none'
      style={[StyleSheet.absoluteFill, styles.clip, { borderRadius: radius }, radiusStyle]}
    >
      {isWeb ? (
        <Animated.View
          style={[StyleSheet.absoluteFill, getWebGlassStyle(isLight, radius), radiusStyle]}
        />
      ) : (
        <>
          <GlassBlur
            blurSize={blurSize}
            tint={glass.blur.tint}
            intensity={glass.blur.intensity}
            blurTarget={realBlurTarget ?? undefined}
          />
          {/* The fill must sit ABOVE the BlurView: a live dimezis/iOS snapshot
              is opaque, so a backgroundColor under it never shows through. */}
          <View style={[StyleSheet.absoluteFill, fill]} />
        </>
      )}
      {/* Normalizes the frost toward the theme surface over colorful content. */}
      <View
        pointerEvents='none'
        style={[StyleSheet.absoluteFill, { backgroundColor: getGlassWash(isLight) }]}
      />
      {/* The sheen is a light-theme depth cue only: in the dark theme the user
          asked for a flat glass without the white top glow. */}
      {isLight && (
        <LinearGradient
          pointerEvents='none'
          colors={GLASS.android.sheen.colors}
          style={[styles.sheen, { height: GLASS.android.sheen.heightPercent }]}
        />
      )}
      {/* Web carries its rim on the glass sheet itself. */}
      {!isWeb && <Animated.View style={[StyleSheet.absoluteFill, glass.rim, radiusStyle]} />}
    </Animated.View>
  )
}

const styles = StyleSheet.create({
  clip: {
    overflow: 'hidden',
  },
  sheen: {
    left: 0,
    position: 'absolute',
    right: 0,
    top: 0,
  },
})
