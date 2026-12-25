import { interpolate, type SharedValue, useAnimatedStyle } from 'react-native-reanimated'
import { getBackdropCrossfadeOpacity } from '../lib/getBackdropCrossfadeOpacity'
import { type CollapseHideThresholds } from '../lib/getCollapseHideThresholds'
import { getContainerOpacity, getMiniPlayerOpacity } from '../lib/getContainerOpacity'
import { getFullscreenContentOpacity } from '../lib/getFullscreenContentOpacity'

// Collapse depth over which a group fades out once its hide threshold is crossed.
const COLLAPSE_HIDE_FADE_Q = 0.1

// `progress = 1 - q`: a group is opaque until its collapse-depth threshold is
// crossed, then fades to hidden over the fade window. Symmetric on expand — the
// same ramp runs when progress grows back through the window.
const collapseGroupOpacity = (progress: number, hideQ: number): number => {
  'worklet'
  const revealEnd = 1 - hideQ
  const revealStart = revealEnd - COLLAPSE_HIDE_FADE_Q

  if (progress >= revealEnd) return 1
  if (progress <= revealStart) return 0

  return (progress - revealStart) / COLLAPSE_HIDE_FADE_Q
}

/**
 * Opacity animated styles for the fullscreen content groups that hide before the
 * whole content does (cover, then header).
 * @param progress - Expand/collapse progress (0 = mini pill, 1 = fullscreen).
 * @param thresholds - Collapse depths at which the cover and header start fading out.
 * @param thresholds.coverHideQ - Collapse depth at which the cover starts fading out.
 * @param thresholds.headerHideQ - Collapse depth at which the header starts fading out.
 */
export const useCollapseHideStyles = (
  progress: SharedValue<number>,
  { coverHideQ, headerHideQ }: CollapseHideThresholds,
) => {
  const coverStyle = useAnimatedStyle(() => ({
    opacity: collapseGroupOpacity(progress.value, coverHideQ),
  }))
  const headerStyle = useAnimatedStyle(() => ({
    opacity: collapseGroupOpacity(progress.value, headerHideQ),
  }))

  return { coverStyle, headerStyle }
}

// Opacity animated styles for the expandable player layers.
// Extracted from useExpandAnimation to keep the main hook within the 130-line limit.
export const useOpacityStyles = (progress: SharedValue<number>) => {
  // Blurhash backdrop crossfades over the translucent pill-glass base across
  // the whole flight: continuous ramp, no threshold jump.
  const backdropCrossfadeStyle = useAnimatedStyle(() => ({
    opacity: getBackdropCrossfadeOpacity(progress.value),
  }))
  const backdropStyle = useAnimatedStyle(() => ({
    opacity: interpolate(progress.value, [0, 0.5], [0, 0.5]),
  }))
  // The pill sits at full opacity under the sheet and is revealed the instant
  // the opaque sheet hides at the collapsed rest.
  const miniStyle = useAnimatedStyle(() => ({
    opacity: getMiniPlayerOpacity(progress.value),
  }))
  // Content fades in over the first third of the expand, so the growing sheet
  // reveals it almost immediately; collapse mirrors the ramp while the shrinking
  // clip hides it. The sheet itself stays opaque throughout.
  const fullStyle = useAnimatedStyle(() => ({
    opacity: getFullscreenContentOpacity(progress.value),
  }))
  // Sheet layers (background and fullscreen content) hide at the collapsed
  // rest; the persistent cover stays mounted and visible (clipped to the pill).
  const sheetVisibilityStyle = useAnimatedStyle(() => ({
    opacity: getContainerOpacity(progress.value),
  }))

  return {
    backdropCrossfadeStyle,
    backdropStyle,
    fullStyle,
    miniStyle,
    sheetVisibilityStyle,
  }
}
