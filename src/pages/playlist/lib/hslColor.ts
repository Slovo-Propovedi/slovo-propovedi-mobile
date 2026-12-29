export interface Hsl {
  hue: number
  lightness: number
  saturation: number
}

export const rgbChannelsToHsl = ([red, green, blue]: [number, number, number]): Hsl => {
  const r = red / 255
  const g = green / 255
  const b = blue / 255
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const delta = max - min
  const lightness = (max + min) / 2

  if (delta === 0) return { hue: 0, lightness, saturation: 0 }

  const saturation = delta / (1 - Math.abs(2 * lightness - 1))
  let section = (r - g) / delta + 4

  if (max === r) section = (g - b) / delta
  else if (max === g) section = (b - r) / delta + 2

  return { hue: (section * 60 + 360) % 360, lightness, saturation }
}

// Channel order (0 → 0, 1 → chroma, 2 → secondary) per 60° hue sector.
const HSL_CHANNEL_ORDER: Array<[number, number, number]> = [
  [1, 2, 0],
  [2, 1, 0],
  [0, 1, 2],
  [0, 2, 1],
  [2, 0, 1],
  [1, 0, 2],
]

export const hslToHex = ({ hue, lightness, saturation }: Hsl): string => {
  const chroma = (1 - Math.abs(2 * lightness - 1)) * saturation
  const section = hue / 60
  const secondary = chroma * (1 - Math.abs((section % 2) - 1))
  const min = lightness - chroma / 2
  const components = [0, chroma, secondary]
  const [red, green, blue] = HSL_CHANNEL_ORDER[Math.min(5, Math.floor(section))].map(
    index => components[index],
  )

  return `#${[red, green, blue]
    .map(channel =>
      Math.round((channel + min) * 255)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`
}
