import { StyleSheet, type ViewStyle } from 'react-native'
import Animated, { type AnimatedStyle, useAnimatedStyle } from 'react-native-reanimated'
import { searchFocusMorphDriver } from 'widgets/search-island/@x/morphDrivers'
import { GlassSurface, usePageBlurTarget } from 'shared/ui'
import { getIsWideLayoutSync } from 'shared/ui/layout'
import { PLAYER_SIZES, RADIUSES, useTheme } from 'shared/ui/theme'
import { MINI_PILL_TUCK_DISTANCE } from '../../lib/getMiniPlayerGeometry'
import { resolveArtworkBlurhash } from '../../lib/resolveArtworkBlurhash'
import { useMiniPillShiftTranslateY } from '../../lib/useMiniPillShiftTranslateY'
import { useExpandFlightGeometry } from '../../model/expandFlightContext'
import { miniPillOpacitySv } from '../../model/miniPillFade'
import { type ContainerViewProps } from './ContainerViewProps'
import { PlayerBackdropSurface } from './PlayerBackdropSurface'

/**
 * The player's single glass substrate. At the collapsed rest it is the pill's
 * own glass (same shared `GlassSurface` fill, blur, hairline rim, sheen and
 * radius); the growing sheet is that same surface, with the blurhash backdrop
 * crossfading over it. The cover sits in the container root above this layer,
 * and the transparent pill content host sits between the two.
 * @param root0 - Container geometry/style props plus the shared keyboard lift.
 * @param root0.audio - Current track audio.
 * @param root0.containerStyle - Animated container geometry style.
 * @param root0.currentTheme - Active theme colors.
 * @param root0.keyboardLiftStyle - Keyboard lift of the collapsed chrome layer.
 * @param root0.playlist - Current playlist, if any.
 * @param root0.progress - Expand/collapse progress (0 = mini pill, 1 = fullscreen).
 * @param root0.restingContainerStyle - Committed resting container geometry.
 * @param root0.style - Non-geometric consumer style.
 * @param root0.styles - Player style sheet.
 * @param root0.tabBarHeight - Measured height of the floating tab row.
 */
export const ContainerGlassLayer = ({
  audio,
  containerStyle,
  currentTheme,
  keyboardLiftStyle,
  playlist,
  progress,
  restingContainerStyle,
  style,
  styles,
  tabBarHeight,
}: { keyboardLiftStyle: AnimatedStyle<ViewStyle> } & ContainerViewProps) => {
  const { isLight } = useTheme()
  const pageBlurTarget = usePageBlurTarget()
  const channels = useExpandFlightGeometry()
  const focusProgress = searchFocusMorphDriver.progress
  const pillShift = useMiniPillShiftTranslateY(tabBarHeight)
  const blurhash = resolveArtworkBlurhash(audio, playlist)

  const radiusStyle = useAnimatedStyle(() => {
    const isWideLayout = getIsWideLayoutSync(
      channels.screenWidthShared.value,
      channels.fullScreenHeightShared.value,
      channels.forceWide,
    )
    const restRadius =
      (isWideLayout ? PLAYER_SIZES.wideMiniPlayerHeight : PLAYER_SIZES.miniPlayerHeight) / 2
    const expand = Math.min(Math.max(progress.value, 0), 1)

    return { borderRadius: restRadius * (1 - expand) }
  })
  const tuckStyle = useAnimatedStyle(() => {
    const p = progress.value
    const tuckY = (MINI_PILL_TUCK_DISTANCE * focusProgress.value + pillShift.value) * (1 - p)

    return {
      opacity: p > 0 ? 1 : miniPillOpacitySv.value,
      transform: [{ translateY: tuckY }],
    }
  })

  return (
    <Animated.View
      pointerEvents='none'
      style={[styles.glassLayer, containerStyle, restingContainerStyle, style, keyboardLiftStyle]}
    >
      <Animated.View pointerEvents='none' style={[StyleSheet.absoluteFill, tuckStyle]}>
        <GlassSurface
          isLight={isLight}
          radius={RADIUSES.round}
          radiusStyle={radiusStyle}
          blurTarget={pageBlurTarget}
          key={isLight ? 'light' : 'dark'}
        />
        <PlayerBackdropSurface
          blurhash={blurhash}
          progress={progress}
          fallbackColor={currentTheme.surface}
        />
      </Animated.View>
    </Animated.View>
  )
}
