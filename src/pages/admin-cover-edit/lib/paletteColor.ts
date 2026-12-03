export interface HsvColor {
  hue: number
  saturation: number
  value: number
}

interface HueSaturation {
  hue: number
  saturation: number
}

const HEX_PATTERN = /^#?([0-9a-f]{6})$/i
const FULL_CIRCLE = 360
const SECTOR = 60

const clamp01 = (value: number) => Math.min(1, Math.max(0, value))

const channelToHex = (value: number) =>
  Math.round(clamp01(value) * 255)
    .toString(16)
    .padStart(2, '0')

/**
 * Converts an HSV color to a six-digit lowercase `#rrggbb` value.
 * @param color - Hue in degrees, saturation and value in `0..1`.
 * @param color.hue - Hue in degrees.
 * @param color.saturation - Saturation in `0..1`.
 * @param color.value - Brightness in `0..1`.
 */
export const hsvToHex = ({ hue, saturation, value }: HsvColor): string => {
  const normalizedHue = ((hue % FULL_CIRCLE) + FULL_CIRCLE) % FULL_CIRCLE
  const chroma = value * saturation
  const sector = normalizedHue / SECTOR
  const secondary = chroma * (1 - Math.abs((sector % 2) - 1))
  const match = value - chroma

  const channels =
    Math.floor(sector) === 0
      ? [chroma, secondary, 0]
      : Math.floor(sector) === 1
        ? [secondary, chroma, 0]
        : Math.floor(sector) === 2
          ? [0, chroma, secondary]
          : Math.floor(sector) === 3
            ? [0, secondary, chroma]
            : Math.floor(sector) === 4
              ? [secondary, 0, chroma]
              : [chroma, 0, secondary]

  return `#${channels.map(channel => channelToHex(channel + match)).join('')}`
}

/**
 * Converts a six-digit hex color into HSV. Invalid input becomes black.
 * @param hex - `#rrggbb`, with or without the leading `#`.
 */
export const hexToHsv = (hex: string): HsvColor => {
  const match = HEX_PATTERN.exec(hex)
  if (!match) return { hue: 0, saturation: 0, value: 0 }

  const int = Number.parseInt(match[1], 16)
  const red = ((int >> 16) & 255) / 255
  const green = ((int >> 8) & 255) / 255
  const blue = (int & 255) / 255
  const max = Math.max(red, green, blue)
  const min = Math.min(red, green, blue)
  const delta = max - min
  const rawHue =
    delta === 0
      ? 0
      : max === red
        ? SECTOR * (((green - blue) / delta) % 6)
        : max === green
          ? SECTOR * ((blue - red) / delta + 2)
          : SECTOR * ((red - green) / delta + 4)

  return {
    hue: (rawHue + FULL_CIRCLE) % FULL_CIRCLE,
    saturation: max === 0 ? 0 : delta / max,
    value: max,
  }
}

/**
 * Maps a touch inside a square hue wheel to its hue and saturation. The wheel
 * center is its midpoint, the rim is full saturation.
 * @param x - Touch x within the wheel.
 * @param y - Touch y within the wheel.
 * @param size - Wheel side length.
 */
export const hueSaturationFromPoint = (x: number, y: number, size: number): HueSaturation => {
  if (size <= 0) return { hue: 0, saturation: 0 }

  const radius = size / 2
  const dx = x - radius
  const dy = y - radius
  const distance = Math.min(Math.hypot(dx, dy), radius)

  return {
    hue: ((Math.atan2(dy, dx) * 180) / Math.PI + FULL_CIRCLE) % FULL_CIRCLE,
    saturation: distance / radius,
  }
}

/**
 * Maps a touch along the brightness track to a `0..1` value.
 * @param x - Touch x within the track.
 * @param width - Track width.
 */
export const brightnessFromOffset = (x: number, width: number): number =>
  width <= 0 ? 0 : clamp01(x / width)
