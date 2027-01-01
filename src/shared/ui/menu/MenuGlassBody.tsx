import { type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native'
import { type AnimatedStyle } from 'react-native-reanimated'
import { isTVPlatform } from '../../lib/tv/isTVPlatform'
import { GlassSurface } from '../glass/GlassSurface'
import { useTheme } from '../theme/ThemeContext/useTheme'
import { MENU_CORNER_RADIUS } from './menuConstants'

/**
 * Frosted-glass background for menu surfaces: the material is the shared
 * `GlassSurface` recipe (blur/fill/wash/sheen/rim as every glass element), so
 * the menu reads identical to the islands. Menu specifics kept here:
 * - `radiusStyle` (the kernel's animated corner radii) drives both the clip and
 *   the hairline rim, so the droplet morph never cuts the glass;
 * - `blurTarget={null}`: menus sit above the page (and in a native `Modal`),
 *   so they must not blur the page's Android backdrop target;
 * - TV: solid opaque surface (no blur) for perf/focus stability.
 * @param props - Optional animated corner-radius style for the glass shape.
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

  return (
    <GlassSurface
      blurTarget={null}
      isLight={isLight}
      radiusStyle={radiusStyle}
      radius={MENU_CORNER_RADIUS}
    />
  )
}
