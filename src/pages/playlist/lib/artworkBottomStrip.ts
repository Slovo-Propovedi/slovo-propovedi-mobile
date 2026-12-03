import { loadImageManipulator } from './loadImageManipulator'

let hasWarnedMissingImageManipulator = false

// Cosmetic feature: a missing native module must never crash the app (the
// Issue #45 class). The manipulator is imported lazily so a build without it
// only skips the bottom-strip extraction and falls back to whole-image colors,
// instead of failing app startup — this is the user-reported reload crash
// "Cannot find native module 'ExpoImageManipulator'". The failure is surfaced
// once and rethrown for the caller's fallback chain; it never becomes an
// unhandled rejection.
const loadImageManipulatorOrWarn = async () => {
  try {
    return await loadImageManipulator()
  } catch (error) {
    if (!hasWarnedMissingImageManipulator) {
      hasWarnedMissingImageManipulator = true
      console.warn('expo-image-manipulator is unavailable; using whole-image artwork colors', error)
    }

    throw error
  }
}

/**
 * Height, in source-image pixels, of the bottom strip the artwork palette is
 * read from. A few pixels are enough: the hero gradient must continue the color
 * the artwork actually ends with, not the whole-image dominant.
 */
export const BOTTOM_STRIP_HEIGHT_PX = 10

/**
 * A vertical slice of the bottom strip. Equal `count` segments span the image
 * width; `index` selects the 0-based slice from the left.
 */
export interface StripSegment {
  count: number
  index: number
}

const WHOLE_STRIP: StripSegment = { count: 1, index: 0 }

/**
 * Full-width (or one segment of the width) crop anchored to the image's bottom
 * edge. Segment bounds are floored, so an indivisible width remainder lands in
 * the last segment and the slices never overlap.
 * @param imageSize - Decoded image dimensions in pixels.
 * @param imageSize.height - Image height in pixels.
 * @param imageSize.width - Image width in pixels.
 * @param segment - Which vertical slice of the strip to crop; the whole width by default.
 * @returns Crop rectangle covering the strip segment, clamped to the image height.
 */
export const getBottomStripCrop = (
  imageSize: {
    height: number
    width: number
  },
  segment: StripSegment = WHOLE_STRIP,
): { height: number; originX: number; originY: number; width: number } => {
  if (imageSize.width <= 0 || imageSize.height <= 0)
    throw new Error(`Invalid image size: ${imageSize.width}x${imageSize.height}`)

  if (segment.count <= 0 || segment.index < 0 || segment.index >= segment.count)
    throw new Error(`Invalid strip segment: ${segment.index}/${segment.count}`)

  const height = Math.min(BOTTOM_STRIP_HEIGHT_PX, imageSize.height)
  const originX = Math.floor((imageSize.width * segment.index) / segment.count)
  const endX = Math.floor((imageSize.width * (segment.index + 1)) / segment.count)
  const width = endX - originX

  if (width <= 0)
    throw new Error(`Strip segment too narrow: ${imageSize.width}px / ${segment.count}`)

  return { height, originX, originY: imageSize.height - height, width }
}

/**
 * Crops an artwork's bottom strip (or one vertical segment of it) and saves it
 * to the cache directory. The image is loaded once per call: the crop transforms
 * the already decoded image instead of re-downloading it. Throws when the image
 * cannot be loaded or saved, so callers can fall back to whole-image extraction.
 * @param uri - Artwork or thumbnail URI.
 * @param segment - Which vertical slice of the strip to crop; the whole width by default.
 * @returns Local URI of the saved strip segment.
 */
export const cropArtworkBottomStrip = async (
  uri: string,
  segment: StripSegment = WHOLE_STRIP,
): Promise<string> => {
  const { ImageManipulator, SaveFormat } = await loadImageManipulatorOrWarn()
  const context = ImageManipulator.manipulate(uri)

  try {
    const image = await context.renderAsync()
    const strip = await context.crop(getBottomStripCrop(image, segment)).renderAsync()
    image.release()

    try {
      const saved = await strip.saveAsync({ format: SaveFormat.PNG })

      return saved.uri
    } finally {
      strip.release()
    }
  } finally {
    context.release()
  }
}
