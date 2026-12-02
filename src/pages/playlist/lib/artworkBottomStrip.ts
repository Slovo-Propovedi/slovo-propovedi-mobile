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
 * Full-width crop anchored to the image's bottom edge.
 * @param imageSize - Decoded image dimensions in pixels.
 * @param imageSize.height - Image height in pixels.
 * @param imageSize.width - Image width in pixels.
 * @returns Crop rectangle covering the bottom strip, clamped to the image height.
 */
export const getBottomStripCrop = (imageSize: {
  height: number
  width: number
}): { height: number; originX: number; originY: number; width: number } => {
  if (imageSize.width <= 0 || imageSize.height <= 0)
    throw new Error(`Invalid image size: ${imageSize.width}x${imageSize.height}`)

  const height = Math.min(BOTTOM_STRIP_HEIGHT_PX, imageSize.height)

  return { height, originX: 0, originY: imageSize.height - height, width: imageSize.width }
}

/**
 * Crops an artwork to its bottom strip and saves the strip to the cache
 * directory. The image is loaded once: the crop transforms the already decoded
 * image instead of re-downloading it. Throws when the image cannot be loaded or
 * saved, so callers can fall back to whole-image extraction.
 * @param uri - Artwork or thumbnail URI.
 * @returns Local URI of the saved bottom strip.
 */
export const cropArtworkBottomStrip = async (uri: string): Promise<string> => {
  const { ImageManipulator, SaveFormat } = await loadImageManipulatorOrWarn()
  const context = ImageManipulator.manipulate(uri)

  try {
    const image = await context.renderAsync()
    const strip = await context.crop(getBottomStripCrop(image)).renderAsync()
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
