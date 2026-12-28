import { StyleSheet, type ViewStyle } from 'react-native'
import Animated, { type AnimatedStyle, useAnimatedStyle } from 'react-native-reanimated'
import { GlassSurface, usePageBlurTarget } from 'shared/ui'
import { miniPillOpacitySv } from '../../model/miniPillFade'
import { type ContainerViewProps } from './ContainerViewProps'
import { useGlassTransitStyles } from './useGlassTransitStyles'

/**
 * Resting hardware-blur glass (shared `GlassSurface` + BlurView) on its
 * committed settled layout (`restingGlassStyle`, the shadow-tree base). Its
 * geometry lives in `useGlassTransitStyles`: the live bar morph and the expand
 * flight move the layer on a compositor transform only, and the base layout
 * follows the settled pose on the UI thread the moment the morph lands. The
 * crossfade opacity swaps it out for the flight glass surface while the sheet
 * is moving.
 * @param root0 - Blur glass props.
 * @param root0.blurOpacityStyle - Crossfade opacity (1 at settled rest, 0 in flight).
 * @param root0.isLight - Active theme for the shared glass recipe.
 * @param root0.progress - Expand/collapse progress (tuck + keyboard-lift gates).
 * @param root0.restingGlassStyle - Committed settled layout of the glass layer.
 * @param root0.styles - Player style sheet.
 * @param root0.tabBarHeight - Measured height of the floating tab row.
 */
export const BlurGlassLayer = ({
  blurOpacityStyle,
  isLight,
  progress,
  restingGlassStyle,
  styles,
  tabBarHeight,
}: {
  blurOpacityStyle: AnimatedStyle<ViewStyle>
  isLight: boolean
  progress: ContainerViewProps['progress']
  restingGlassStyle: ContainerViewProps['collapsedGlassStyle']
  styles: ContainerViewProps['styles']
  tabBarHeight: number
}) => {
  const pageBlurTarget = usePageBlurTarget()
  const { baseLayoutStyle, transitStyle } = useGlassTransitStyles({
    progress,
    restingGlassStyle,
    tabBarHeight,
  })
  const fadeStyle = useAnimatedStyle(() => {
    const p = progress.value

    return { opacity: p > 0 ? 1 : miniPillOpacitySv.value }
  })
  const radius = restingGlassStyle.borderTopLeftRadius

  return (
    <Animated.View
      pointerEvents='none'
      style={[
        styles.blurGlassLayer,
        baseLayoutStyle,
        transitStyle,
        restingGlassStyle,
        blurOpacityStyle,
      ]}
    >
      <Animated.View pointerEvents='none' style={[StyleSheet.absoluteFill, fadeStyle]}>
        <GlassSurface
          isLight={isLight}
          blurTarget={pageBlurTarget}
          key={isLight ? 'light' : 'dark'}
          radius={typeof radius === 'number' ? radius : 0}
        />
      </Animated.View>
    </Animated.View>
  )
}
