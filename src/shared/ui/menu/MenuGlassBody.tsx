import { Platform, StyleSheet, View } from 'react-native'
import { isTVPlatform } from '../../lib/tv/isTVPlatform'
import { getGlassFill, getGlassTint, getGlassWash, GLASS } from '../glass/glass'
import { GlassBlur } from '../glass/GlassBlur'
import { getWebGlassStyle } from '../glass/webGlass'
import { useTheme } from '../theme/ThemeContext/useTheme'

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
 *   the translucent tint when backdrop-filter is unsupported.
 * - Native: BlurView (iOS backdrop blur; Android no-target -> tint only) plus a
 *   translucent theme-surface tint so text stays readable over the dim backdrop.
 */
export const MenuGlassBody = () => {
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
      // Radius 0: the parent surface clips to the animated corner radius.
      // Same recipe as GlassSurface web: blur+saturate sheet + theme wash for
      // readability over colorful/dimmed backdrops.
      return (
        <>
          <View
            pointerEvents='none'
            testID='menu-glass-web'
            style={[StyleSheet.absoluteFill, getWebGlassStyle(isLight, 0)]}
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
