import { forwardRef, type ReactNode } from 'react'
import {
  type StyleProp,
  StyleSheet,
  View,
  type ViewInstance,
  type ViewProps,
  type ViewStyle,
} from 'react-native'
import { RADIUSES } from '../theme/themed'
import { type BlurTargetRef } from './blurTargets'
import { GlassSurface } from './GlassSurface'

export type GlassPillShape = 'capsule' | 'circle'

/**
 * Reusable glass pill/circle host: one `GlassSurface` background plus the shape
 * handling every glass control repeats. A shared primitive is justified because
 * the playlist page alone routes four surfaces through it (header islands, hero
 * buttons, in-place search field) and the bottom chrome uses the sibling
 * `GlassIsland`; keeping the recipe here means a fill/rim/shape change lands in
 * one place instead of four.
 *
 * Both shapes use the full-round token: the platform clamps it to half the
 * shorter side, so a square host reads as a strict circle and a wider one as a
 * capsule. The shapes only own what actually differs by geometry — a circle
 * centres its single control, a capsule leaves layout (a row, its padding, an
 * overflowing dropdown) to the consumer. The glass surface clips its own
 * layers, so the host never clips children: a focus ring can wrap outside it.
 *
 * `blurTarget` keeps the per-surface rule from `docs/features/theme.md`:
 * omit it for surfaces OUTSIDE the page's Android blur target (header islands
 * inherit it from `BlurTargetProvider`, exactly like the tab bar), pass `null`
 * for surfaces INSIDE it (hero buttons, the search field) — a native blur of
 * their own ancestor recurses HWUI.
 * @param props - Glass pill props.
 * @param props.blurTarget - Explicit backdrop; `undefined` inherits the provider, `null` opts out.
 * @param props.children - Content drawn above the glass.
 * @param props.isLight - Active theme, selecting the shared glass fill and rim.
 * @param props.onLayout - Layout handler of the host (the islands measure it).
 * @param props.shape - Circle (centred, clipped) or capsule (content-owned).
 * @param props.style - Consumer geometry (size, spacing), never glass styling.
 * @param props.testID - Host identity for tests.
 */
export const GlassPill = forwardRef<
  ViewInstance,
  {
    blurTarget?: BlurTargetRef | null
    children?: ReactNode
    isLight: boolean
    onLayout?: ViewProps['onLayout']
    shape?: GlassPillShape
    style?: StyleProp<ViewStyle>
    testID?: string
  }
>(({ blurTarget, children, isLight, onLayout, shape = 'capsule', style, testID }, ref) => {
  const isCircle = shape === 'circle'

  return (
    <View
      ref={ref}
      testID={testID}
      onLayout={onLayout}
      style={[styles.host, isCircle && styles.circle, style]}
    >
      <GlassSurface isLight={isLight} blurTarget={blurTarget} radius={RADIUSES.round} />
      {children}
    </View>
  )
})
GlassPill.displayName = 'GlassPill'

const styles = StyleSheet.create({
  circle: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  host: {
    borderRadius: RADIUSES.round,
    position: 'relative',
  },
})
