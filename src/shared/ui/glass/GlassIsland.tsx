import { forwardRef } from 'react'
import { StyleSheet, type ViewInstance } from 'react-native'
import Animated from 'react-native-reanimated'
import { PressableButton } from '../pressable-button/PressableButton'
import { RADIUSES } from '../theme/themed'
import { createGlassStyles } from './glass'
import { type GlassIslandProps } from './GlassIslandProps'
import { GlassSurface } from './GlassSurface'

const AnimatedPressable = Animated.createAnimatedComponent(PressableButton)

/**
 * The shared host frame of every bottom-chrome island: one host, one
 * `GlassSurface`, one content slot. Using it guarantees all islands share the
 * literal same glass structure — only the per-surface geometry and content
 * differ.
 *
 * Скругление всегда равно половине высоты элемента: платформа клампит
 * full-round до min(w,h)/2, отдельные константы радиуса не нужны.
 */
export const GlassIsland = forwardRef<ViewInstance, GlassIslandProps>((props, ref) => {
  const {
    accessibilityElementsHidden,
    accessibilityLabel,
    accessibilityRole,
    animatedStyle,
    blurTarget,
    children,
    focusable,
    glassStyle,
    hasTVPreferredFocus,
    hostStyle,
    importantForAccessibility,
    isLight,
    nextFocusDown,
    nextFocusLeft,
    nextFocusRight,
    nextFocusUp,
    onBlur,
    onFocus,
    onKeyDown,
    onPress,
    pointerEvents,
    tabIndex,
  } = props
  const radius = RADIUSES.round
  const hostStyles = [hostStyle, createGlassStyles(isLight, radius).containerPlain, animatedStyle]
  const surface = (
    <GlassSurface
      radius={radius}
      isLight={isLight}
      blurTarget={blurTarget}
      key={isLight ? 'light' : 'dark'}
    />
  )
  const glass = glassStyle ? (
    <Animated.View pointerEvents='none' style={[StyleSheet.absoluteFill, glassStyle]}>
      {surface}
    </Animated.View>
  ) : (
    surface
  )
  const pointerProps = pointerEvents === undefined ? {} : { pointerEvents }

  if (onPress)
    return (
      <AnimatedPressable
        ref={ref}
        onBlur={onBlur}
        onPress={onPress}
        onFocus={onFocus}
        style={hostStyles}
        tabIndex={tabIndex}
        onKeyDown={onKeyDown}
        focusable={focusable}
        nextFocusUp={nextFocusUp}
        nextFocusDown={nextFocusDown}
        nextFocusLeft={nextFocusLeft}
        nextFocusRight={nextFocusRight}
        accessibilityRole={accessibilityRole}
        accessibilityLabel={accessibilityLabel}
        hasTVPreferredFocus={hasTVPreferredFocus}
        importantForAccessibility={importantForAccessibility}
        accessibilityElementsHidden={accessibilityElementsHidden}
        {...pointerProps}
      >
        {glass}
        {children}
      </AnimatedPressable>
    )

  return (
    <Animated.View
      ref={ref}
      style={hostStyles}
      onKeyDown={onKeyDown}
      importantForAccessibility={importantForAccessibility}
      accessibilityElementsHidden={accessibilityElementsHidden}
      {...pointerProps}
    >
      {glass}
      {children}
    </Animated.View>
  )
})
GlassIsland.displayName = 'GlassIsland'
