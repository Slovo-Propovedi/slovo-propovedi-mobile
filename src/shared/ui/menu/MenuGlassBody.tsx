import { Platform, type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native'
import Animated, { type AnimatedStyle } from 'react-native-reanimated'
import { isTVPlatform } from '../../lib/tv/isTVPlatform'
import { getGlassFill, getGlassTint, getGlassWash, GLASS } from '../glass/glass'
import { GlassBlur } from '../glass/GlassBlur'
import { getWebGlassStyle } from '../glass/webGlass'
import { useTheme } from '../theme/ThemeContext/useTheme'
import { MENU_CORNER_RADIUS } from './menuConstants'

const TINT_OPACITY = 0.72

const supportsBackdropFilter = (): boolean => {
  const css = (globalThis as { CSS?: { supports?: (prop: string, value?: string) => boolean } }).CSS
  if (!css?.supports) return false
  return (
    css.supports('backdrop-filter', 'blur(1px)') ||
    css.supports('-webkit-backdrop-filter', 'blur(1px)')
  )
}

/**
 * Frosted-glass background for menu surfaces. Renders the blur/tint material
 * as absolute-fill layers; the parent clips to the animated corner radius.
 *
 * - TV: solid opaque surface (no blur) for perf/focus stability.
 * - Web: same CSS backdrop-filter glass as GlassSurface/islands (blur +
 *   saturate, translucent tint, hairline rim) via webGlass.ts; falls back to
 *   the translucent tint when backdrop-filter is unsupported. The rim follows
 *   `radiusStyle` (the kernel's animated corner radii) so it stays congruent
 *   with the surface shape through the droplet morph instead of being cut by
 *   the parent's rounded clip.
 * - Native: BlurView (iOS backdrop blur; Android no-target -> tint only) plus a
 *   translucent theme-surface tint so text stays readable over the dim backdrop.
 * @param props - Optional animated corner-radius style for the web rim.
 * @param props.radiusStyle - Animated border-radius style matching the surface.
 */
export const MenuGlassBody = ({
  radiusStyle,
}: {
  radiusStyle?: StyleProp<AnimatedStyle<ViewStyle>>
} = {}) => {
  const { currentTheme, isLight } = useTheme()

  if (isTVPlatform())
    return (
      <View
        pointerEvents='none'
        testID='menu-glass-solid'
        style={[StyleSheet.absoluteFill, { backgroundColor: currentTheme.surface }]}
      />
    )

  if (Platform.OS === 'web') {
    if (supportsBackdropFilter())
      // Same recipe as GlassSurface web: blur+saturate sheet + theme wash for
      // readability over colorful/dimmed backdrops. The rim's radius follows
      // the animated surface radius (static rest radius as fallback) so the
      // hairline stays congruent with the rounded clip.
      return (
        <>
          <Animated.View
            pointerEvents='none'
            testID='menu-glass-web'
            style={[
              StyleSheet.absoluteFill,
              getWebGlassStyle(isLight, MENU_CORNER_RADIUS),
              radiusStyle,
            ]}
          />
          <View
            pointerEvents='none'
            style={[StyleSheet.absoluteFill, { backgroundColor: getGlassWash(isLight) }]}
          />
        </>
      )

    return (
      <View
        pointerEvents='none'
        testID='menu-glass-tint'
        style={[
          StyleSheet.absoluteFill,
          { backgroundColor: currentTheme.surface, opacity: TINT_OPACITY },
        ]}
      />
    )
  }

  return (
    <>
      <GlassBlur tint={getGlassTint(isLight)} intensity={GLASS.blur.intensity} />
      <View
        pointerEvents='none'
        style={[StyleSheet.absoluteFill, { backgroundColor: getGlassFill(isLight) }]}
      />
      <View
        pointerEvents='none'
        style={[StyleSheet.absoluteFill, { backgroundColor: getGlassWash(isLight) }]}
      />
      <View
        pointerEvents='none'
        testID='menu-glass-tint'
        style={[
          StyleSheet.absoluteFill,
          { backgroundColor: currentTheme.surface, opacity: TINT_OPACITY },
        ]}
      />
    </>
  )
}
