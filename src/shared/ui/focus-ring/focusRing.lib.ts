import { RADIUSES } from '../theme/themed'

// Controls that paint no radius of their own still read as app corners, not
// browser-sharp boxes.
const DEFAULT_FOCUS_RING_RADIUS = RADIUSES.low

// Reads the radius the host style itself declares, with the same precedence
// `StyleSheet.flatten` applies (later entries win). Function, animated and empty
// styles hide a plain radius, so those controls fall back to the default.
const findBorderRadius = (style: unknown): unknown => {
  if (Array.isArray(style)) {
    for (let index = style.length - 1; index >= 0; index -= 1) {
      const radius = findBorderRadius(style[index])
      if (radius !== undefined) return radius
    }

    return undefined
  }

  if (typeof style !== 'object' || style === null || !('borderRadius' in style)) return undefined

  return style.borderRadius
}

export const getFocusRingRadius = (style: unknown): number => {
  const radius = findBorderRadius(style)

  return typeof radius === 'number' ? radius : DEFAULT_FOCUS_RING_RADIUS
}
