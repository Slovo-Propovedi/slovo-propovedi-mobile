#!/usr/bin/env node
// Generates assets/tv-banner.png — the Android TV launcher tile (320x180dp = 640x360px).
// The tile is brand orange end to end with the dark brand mark centred: the launcher already
// prints the app name under the banner, so the artwork carries the mark alone. The mark comes
// from assets/light-splash-icon.png (dark monochrome mark on transparent) and is recoloured
// with the colour sampled from that image, so the banner follows a brand-mark update.
// The committed PNG is the deliverable; this script only exists to regenerate it.
import sharp from 'sharp'

const SOURCE_MARK = 'assets/light-splash-icon.png'
const OUTPUT = 'assets/tv-banner.png'
const WIDTH = 640
const HEIGHT = 360
// Same value as COLORS.primary / LightTheme.primary in src/shared/ui/theme.
const BRAND_ORANGE = '#f16031'
// The mark is wide and short, so its width binds the scale: 400px wide keeps it at ~44% of
// the frame height, generously centred without crowding the tile's focus-zoom crop.
const MARK_WIDTH = 400

const toHex = ([r, g, b]) =>
  `#${[r, g, b].map(channel => channel.toString(16).padStart(2, '0')).join('')}`

const extractMark = async () => {
  const { data, info } = await sharp(SOURCE_MARK)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })
  const opaqueColours = new Map()
  let left = info.width
  let top = info.height
  let right = -1
  let bottom = -1

  for (let y = 0; y < info.height; y++) {
    for (let x = 0; x < info.width; x++) {
      const index = (y * info.width + x) * 4
      const alpha = data[index + 3]

      if (alpha === 0) continue

      left = Math.min(left, x)
      right = Math.max(right, x)
      top = Math.min(top, y)
      bottom = Math.max(bottom, y)

      if (alpha === 255) {
        const colour = data[index] + ',' + data[index + 1] + ',' + data[index + 2]
        opaqueColours.set(colour, (opaqueColours.get(colour) ?? 0) + 1)
      }
    }
  }

  if (right < 0) throw new Error(`No app mark found in ${SOURCE_MARK}`)

  const [[dominant]] = [...opaqueColours.entries()].sort(([, a], [, b]) => b - a)
  const ink = dominant.split(',').map(Number)

  // The mark is a flat silhouette: keep the source alpha, paint it in the sampled ink colour.
  const pixels = Buffer.alloc(data.length)

  for (let index = 0; index < data.length; index += 4) {
    pixels[index] = ink[0]
    pixels[index + 1] = ink[1]
    pixels[index + 2] = ink[2]
    pixels[index + 3] = data[index + 3]
  }

  const mark = await sharp(pixels, {
    raw: { width: info.width, height: info.height, channels: 4 },
  })
    .extract({ left, top, width: right - left + 1, height: bottom - top + 1 })
    .png()
    .toBuffer()

  return { ink: toHex(ink), mark }
}

const main = async () => {
  const { ink, mark } = await extractMark()
  const sizedMark = await sharp(mark)
    .resize({ width: MARK_WIDTH, kernel: 'lanczos3' })
    .png()
    .toBuffer()
  const markMeta = await sharp(sizedMark).metadata()

  await sharp({ create: { width: WIDTH, height: HEIGHT, channels: 4, background: BRAND_ORANGE } })
    .composite([
      {
        input: sizedMark,
        left: Math.round((WIDTH - markMeta.width) / 2),
        top: Math.round((HEIGHT - markMeta.height) / 2),
      },
    ])
    .png()
    .toFile(OUTPUT)

  const result = await sharp(OUTPUT).metadata()
  const heightShare = Math.round((markMeta.height / HEIGHT) * 100)
  console.log(
    `Saved ${OUTPUT}: ${result.width}x${result.height}, ink ${ink}, mark ${heightShare}% of height`,
  )

  if (result.width !== WIDTH || result.height !== HEIGHT)
    throw new Error(`Expected ${WIDTH}x${HEIGHT}, got ${result.width}x${result.height}`)
}

main().catch(error => {
  console.error(error)
  process.exitCode = 1
})
