import { RADIUSES } from '../theme/themed'

// Controls that paint no radius of their own still read as app corners, not
// browser-sharp boxes.
const DEFAULT_FOCUS_RING_RADIUS = RADIUSES.low

type RadiusStyleKey = 'borderRadius' | 'height' | 'width'

// Reads the last declared value with the same precedence `StyleSheet.flatten`
// applies. Function styles are resolved once with a neutral press state (the
// state a wrapper such as IconButton builds for us), so their radius is visible
// without a real focus event.
const findStyleValue = (style: unknown, key: RadiusStyleKey): unknown => {
  if (typeof style === 'function') {
    const resolved: unknown = style({ focused: false, pressed: false })

    return findStyleValue(resolved, key)
  }

  if (Array.isArray(style)) {
    for (let index = style.length - 1; index >= 0; index -= 1) {
      const value = findStyleValue(style[index], key)
      if (value !== undefined) return value
    }

    return undefined
  }

  if (typeof style !== 'object' || style === null || !(key in style)) return undefined

  const value: unknown = Reflect.get(style, key)

  return value
}

// RADIUSES.round is a clamp request, not a pixel radius: resolve it to half the
// shorter side so a circle gets a circle and a pill gets a capsule. Without
// dimensions, keep the token and let RN clamp it to the laid-out element.
export const getFocusRingRadius = (style: unknown): number => {
  const radius = findStyleValue(style, 'borderRadius')

  if (typeof radius !== 'number') return DEFAULT_FOCUS_RING_RADIUS
  if (radius !== RADIUSES.round) return radius

  const width = findStyleValue(style, 'width')
  const height = findStyleValue(style, 'height')

  if (typeof width !== 'number' || typeof height !== 'number') return radius

  return Math.min(width, height) / 2
}
